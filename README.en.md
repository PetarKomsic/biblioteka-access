<div align="center">

<img src="docs/assets/bookshelf.png" width="120" alt="Minecraft bookshelf">

# 📚 Biblioteka (Library)

### Library management system · Microsoft Access + web version

Tracks books, physical copies, readers and loans, with rules that stop the same copy
from being lent to two readers at the same time.

**🌐 English · [BHS](README.md)**

![Microsoft Access](https://img.shields.io/badge/Microsoft_Access-A4373A?style=for-the-badge&logo=microsoftaccess&logoColor=white)
[![SQL](https://img.shields.io/badge/SQL-10_queries-E7AD52?style=for-the-badge&logo=databricks&logoColor=white)](sql/)
[![SQLite](https://img.shields.io/badge/SQLite-port-003B57?style=for-the-badge&logo=sqlite&logoColor=white)](sql/sqlite/biblioteka.sql)
[![JavaScript](https://img.shields.io/badge/Web_demo-vanilla_JS-1D3528?style=for-the-badge&logo=javascript&logoColor=F7DF1E)](docs/)

**[🌐 Open the live demo](https://petarkomsic.github.io/biblioteka-access/)** &nbsp;·&nbsp;
**[🗄️ SQL code](sql/)**

<sub>ℹ️ All reader names and e-mail addresses in the demo are randomly generated and do not belong to real people.</sub>

<sub>Course project for <b>KN220 Databases</b> · Faculty of Science, University of Sarajevo · 2026/2027</sub>

</div>

<br>

<p align="center">
  <img src="dokumentacija/web/glavni-meni.png" alt="Main menu of the web version" width="92%">
</p>

> **Note on language.** The application itself (Access forms, web demo, table and column names,
> error messages) is in BHS (Bosnian/Croatian/Serbian), the language of the course. This page explains it in English.
> A short glossary is at the [bottom](#-glossary).

---

## ✨ At a glance

<table>
<tr>
<td width="50%" valign="top">

**🧩 Problem**

A library can own several copies of the same title. When one is lent out,
the librarian must instantly see whether another is free and who has which copy.

</td>
<td width="50%" valign="top">

**💡 Solution**

Book and physical copy are separate tables. A loan is tied to one specific
copy (`INV-003`), not to the title.

</td>
</tr>
<tr>
<td valign="top">

**🛡️ Data integrity**

Referential integrity on every relationship, validation rules, unique
indexes and a **data macro** that blocks double lending.

</td>
<td valign="top">

**📊 Views**

Active loans, overdue loans, returned loans, catalogue, monthly
statistics, loan history and a crosstab query.

</td>
</tr>
</table>

<div align="center">

| 🗃️ Tables | 🔎 Queries | 🪟 Forms | 📑 Reports | ⚙️ Macros |
|:---:|:---:|:---:|:---:|:---:|
| **5** | **10** | **9** | **5** | **UI + data macro** |

</div>

---

## 🗺️ Data model

```mermaid
erDiagram
    AUTOR     ||--o{ KNJIGA    : "writes"
    KNJIGA    ||--o{ PRIMJERAK : "has"
    CITATELJ  ||--o{ POSUDBA   : "borrows"
    PRIMJERAK ||--o{ POSUDBA   : "is lent through"

    AUTOR {
        int  AutorID PK
        text Ime "first name"
        text Prezime "last name"
    }
    KNJIGA {
        int  KnjigaID PK
        text Naslov "title"
        text ISBN "13 digits, unique"
        int  GodinaIzdanja "1 to current year"
        int  AutorID FK
    }
    PRIMJERAK {
        int  PrimjerakID PK
        text InventarniBroj "INV-###, unique"
        int  KnjigaID FK
    }
    CITATELJ {
        int  CitateljID PK
        text Ime "first name"
        text Prezime "last name"
        text EMail "optional"
        text ClanskiBroj "CL-###, unique"
    }
    POSUDBA {
        int  PosudbaID PK
        date DatumPosudbe "loan date, default Date()"
        date RokPovratka "due date, >= loan date"
        date DatumPovratka "return date, NULL = active"
        int  CitateljID FK
        int  PrimjerakID FK
    }
```

<details>
<summary><b>📐 Original ER diagram and Access relationships</b></summary>
<br>
<p align="center">
  <img src="dokumentacija/er-dijagram.png" alt="ER diagram" width="85%"><br><br>
  <img src="dokumentacija/screenshots/03-relacije.png" alt="Relationships in Access" width="85%">
</p>
</details>

### Normalization

- **1NF:** every field holds a single value.
- **2NF:** all keys are simple (AutoNumber), so there are no partial dependencies.
- **3NF:** the author's name lives only in `Autor`; `Knjiga` stores just `AutorID`. The same applies to readers in loans.

---

## 🛡️ Database rules

| Field / table | Rule (Validation Rule) | Message (in BHS) |
|---|---|---|
| `Knjiga.ISBN` | `Like "#############"` + unique index | *ISBN must have 13 digits, no dashes* |
| `Knjiga.GodinaIzdanja` | `Between 1 And Year(Date())` | *Enter a publication year from 1 to the current year* |
| `Primjerak.InventarniBroj` | `Like "INV-###"` + unique index | *Enter an inventory number like INV-001* |
| `Citatelj.ClanskiBroj` | `Like "CL-###"`, input mask `"CL-"000` | *Enter a member number like CL-001* |
| `Citatelj.E-Mail` | `Is Null Or (Like "*?@?*.?*" And Not Like "*[ ,;]*")` | *Enter a valid e-mail address* |
| `Ime`, `Prezime`, `Naslov` | `Like "*[! ]*"` (not blank) | *… must not be empty* |
| `Posudba` (record) | `RokPovratka >= DatumPosudbe` and `DatumPovratka Is Null Or >= DatumPosudbe` | *Due date and return date cannot be before the loan date.* |

### ⚡ Data macro: availability check

Attached to the `Posudba` table, event **Before Change**. When an active loan is saved,
the macro looks for another active loan of the same copy. If one exists, saving is aborted.

```vb
If IsNull([DatumPovratka]) Then
    SetLocalVar TrenutnaPosudba = IIf([IsInsert], 0, [PosudbaID])
    LookUpRecord In Posudba AS P
        Where [P].[PrimjerakID] = [Posudba].[PrimjerakID]
          And IsNull([P].[DatumPovratka])
          And [P].[PosudbaID] <> [TrenutnaPosudba]
        RaiseError 1001, "Ovaj primjerak je vec posudjen"   -- "This copy is already lent out"
End If
```

The current record is excluded from the check, so editing an existing active loan
does not count as a duplicate.

<sub>Original XML: [`sql/access/makroi/Posudba_BeforeChange.xml`](sql/access/makroi/Posudba_BeforeChange.xml)</sub>

---

## 🔎 Queries

All 10 queries were extracted directly from the `.accdb` file (system table `MSysQueries`).

| # | Query | Type | What it does |
|:-:|---|---|---|
| 1 | [`AktivnePosudbe`](sql/access/upiti/01_AktivnePosudbe.sql) | SELECT | Active loans (no return date), ordered by due date |
| 2 | [`PosudbeKasne`](sql/access/upiti/02_PosudbeKasne.sql) | SELECT | Active loans past their due date |
| 3 | [`VracenePousdbe`](sql/access/upiti/03_VracenePousdbe.sql) | SELECT | Completed loans, newest return first |
| 4 | [`SlobodniPrimjerci`](sql/access/upiti/04_SlobodniPrimjerci.sql) | Subquery `NOT EXISTS` | Copies that are currently available |
| 5 | [`KatalogKnjiga`](sql/access/upiti/05_KatalogKnjiga.sql) | `LEFT JOIN` + `COUNT` | Titles with their number of copies |
| 6 | [`HistorijaPosudbi`](sql/access/upiti/06_HistorijaPosudbi.sql) | Parameter | All loans of one title |
| 7 | [`HistorijaPosudbiCitatelja`](sql/access/upiti/07_HistorijaPosudbiCitatelja.sql) | Parameter | All loans of one reader |
| 8 | [`MjesecniPregledPosudbi`](sql/access/upiti/08_MjesecniPregledPosudbi.sql) | Aggregate `GROUP BY` | Loans per month |
| 9 | [`NajposudjivanijaKnjiga`](sql/access/upiti/09_NajposudjivanijaKnjiga.sql) | Aggregate `GROUP BY` | Titles ranked by number of loans |
| 10 | [`PosudbaPoCitatelju`](sql/access/upiti/10_PosudbaPoCitatelju.sql) | Crosstab `TRANSFORM … PIVOT` | Readers × years |

<details>
<summary><b>Example: available copies (subquery)</b></summary>

```sql
SELECT k.Naslov, p.InventarniBroj, p.PrimjerakID
FROM Knjiga AS k INNER JOIN Primjerak AS p ON k.KnjigaID = p.KnjigaID
WHERE NOT EXISTS (
    SELECT * FROM Posudba AS o
    WHERE o.PrimjerakID = p.PrimjerakID
      AND o.DatumPovratka IS NULL
)
ORDER BY k.Naslov, p.InventarniBroj;
```
</details>

<details>
<summary><b>Example: crosstab query</b></summary>

```sql
TRANSFORM Count(Posudba.PosudbaID) AS CountOfPosudbaID
SELECT Citatelj.ClanskiBroj, Citatelj.Ime, Citatelj.Prezime
FROM Citatelj INNER JOIN Posudba ON Citatelj.CitateljID = Posudba.CitateljID
GROUP BY Citatelj.ClanskiBroj, Citatelj.Ime, Citatelj.Prezime
PIVOT Year([DatumPosudbe]);
```
</details>

---

## 🖼️ Access application

<table>
<tr>
<td width="50%"><img src="dokumentacija/screenshots/01-prijava.png" alt="Login"><p align="center"><sub><b>Login</b></sub></p></td>
<td width="50%"><img src="dokumentacija/screenshots/02-glavni-meni.png" alt="Main menu"><p align="center"><sub><b>Main menu</b></sub></p></td>
</tr>
<tr>
<td><img src="dokumentacija/screenshots/04-forma-knjige.png" alt="Books form"><p align="center"><sub><b>Books with a copies subform</b> (1984 has two copies)</sub></p></td>
<td><img src="dokumentacija/screenshots/08-provjera-dostupnosti.png" alt="Availability check"><p align="center"><sub><b>Data macro</b> blocks lending the same copy twice</sub></p></td>
</tr>
<tr>
<td><img src="dokumentacija/screenshots/07-izvjestaj-kasnjenja.png" alt="Overdue report"><p align="center"><sub><b>Report:</b> overdue loans</sub></p></td>
<td><img src="dokumentacija/screenshots/09-mjesecni-izvjestaj.png" alt="Monthly report"><p align="center"><sub><b>Report:</b> monthly loans with <code>=Sum([BrojPosudbi])</code></sub></p></td>
</tr>
</table>

---

## 🌐 Web version

The [`docs/`](docs/) folder contains a web version of the same application, styled like the
Access forms (dark brown header, green background, pixel-art library). It is plain
HTML/CSS/JS, with no framework and no build step.

- 🔐 login (`admin` / `admin`) and a main menu with live statistics
- 📚 **Books** (with a copies subform), **Readers** and **Authors** forms: record navigation, *New*, *Save*, *Delete*
- ➕ **New loan** and ↩️ **Return a book**
- 🛡️ the same rules as the database: field validation, unique indexes, referential integrity and the copy availability check
- 📊 all 5 reports plus extra queries, each with the original Access SQL underneath
- 💾 data is kept in `localStorage`, with a button to restore the initial data

<table>
<tr>
<td width="50%"><img src="dokumentacija/web/prijava.png" alt="Web: login"></td>
<td width="50%"><img src="dokumentacija/web/knjige.png" alt="Web: books"></td>
</tr>
<tr>
<td><img src="dokumentacija/web/provjera-dostupnosti.png" alt="Web: availability check"></td>
<td><img src="dokumentacija/web/izvjestaj-kasnjenja.png" alt="Web: report"></td>
</tr>
</table>

---

## 🚀 Running it

<details open>
<summary><b>SQLite (no Access needed)</b></summary>

A port of the whole database: tables, CHECK constraints, triggers in place of the data macro,
sample data and every query as a view.

```bash
sqlite3 biblioteka.db < sql/sqlite/biblioteka.sql

sqlite3 -header -column biblioteka.db "SELECT * FROM AktivnePosudbe;"
sqlite3 -header -column biblioteka.db "SELECT * FROM MjesecniPregledPosudbi;"
sqlite3 -header -column biblioteka.db "SELECT * FROM HistorijaPosudbi WHERE Naslov = '1984';"
```
</details>

<details>
<summary><b>Web version locally</b></summary>

Open `docs/index.html` in a browser, or:

```bash
cd docs && python3 -m http.server 8000
# http://localhost:8000
```
</details>

> The original `.accdb` file is not published in this repository. The schema, data, queries
> and macro are all included as plain SQL/XML under [`sql/`](sql/).

---

## 📁 Structure

```text
biblioteka-access/
├── sql/
│   ├── access/
│   │   ├── 01_shema.sql            # tables, keys, indexes, relationships, rules
│   │   ├── 02_podaci.sql           # sample data (INSERT statements)
│   │   ├── upiti/                  # all 10 queries + form row sources
│   │   └── makroi/                 # data macro (XML)
│   └── sqlite/
│       └── biblioteka.sql          # portable port, runs without Access
├── docs/                           # web version (GitHub Pages)
│   ├── index.html · style.css · app.js · data.js
│   └── assets/
└── dokumentacija/
    ├── er-dijagram.png
    ├── screenshots/                # Access application
    └── web/                        # web version
```

---

## 📊 Sample data

<div align="center">

| Authors | Books | Copies | Readers | Loans | Active | Returned |
|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| 13 | 15 | 20 | 12 | 33 | 7 | 26 |

</div>

Reader names and e-mail addresses are randomly generated and do not belong to real people (`citateljN@example.com`).

---

## 📖 Glossary

| BHS | English |
|---|---|
| Autor | Author |
| Knjiga | Book (a title / edition) |
| Primjerak | Copy (a physical item, identified by `InventarniBroj`) |
| Citatelj | Reader (library member) |
| Posudba | Loan |
| InventarniBroj | Inventory number |
| ClanskiBroj | Member number |
| DatumPosudbe | Loan date |
| RokPovratka | Due date |
| DatumPovratka | Return date (`NULL` while the loan is active) |
| Aktivne / Vraćene posudbe | Active / returned loans |
| Kasne | Overdue |
| Slobodni primjerci | Available copies |

---

<div align="center">

**Petar Komšić** · Faculty of Science, University of Sarajevo, Department of Mathematics and Computer Science

<sub>Built in Microsoft Access · SQL extracted from the <code>.accdb</code> file · web version in vanilla JavaScript</sub>

</div>
