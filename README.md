<div align="center">

<img src="docs/assets/bookshelf.png" width="120" alt="Minecraft bookshelf">

# 📚 Biblioteka

### Sistem za upravljanje bibliotekom · Microsoft Access + web verzija

Evidencija knjiga, fizičkih primjeraka, čitatelja i posudbi, s pravilima koja sprječavaju
da isti primjerak istovremeno bude izdat dvama čitateljima.

**🌐 BHS · [English](README.en.md)**

![Microsoft Access](https://img.shields.io/badge/Microsoft_Access-A4373A?style=for-the-badge&logo=microsoftaccess&logoColor=white)
[![SQL](https://img.shields.io/badge/SQL-10_upita-E7AD52?style=for-the-badge&logo=databricks&logoColor=white)](sql/)
[![SQLite](https://img.shields.io/badge/SQLite-port-003B57?style=for-the-badge&logo=sqlite&logoColor=white)](sql/sqlite/biblioteka.sql)
[![JavaScript](https://img.shields.io/badge/Web_demo-vanilla_JS-1D3528?style=for-the-badge&logo=javascript&logoColor=F7DF1E)](docs/)

**[🌐 Otvori web demo](https://petarkomsic.github.io/biblioteka-access/)** &nbsp;·&nbsp;
**[🗄️ SQL kod](sql/)**

<sub>ℹ️ Sva imena čitatelja i e-mail adrese u demou su nasumično generisani, ne radi se o stvarnim osobama.</sub>

<sub>Projekat iz predmeta <b>KN220 Baze podataka</b> · Prirodno-matematički fakultet, Univerzitet u Sarajevu · 2026/2027.</sub>

</div>

<br>

<p align="center">
  <img src="dokumentacija/web/glavni-meni.png" alt="Glavni meni web verzije" width="92%">
</p>

---

## ✨ Ukratko

<table>
<tr>
<td width="50%" valign="top">

**🧩 Problem**

Biblioteka ima više primjeraka istog naslova. Kad je jedan izdat,
bibliotekar mora odmah vidjeti je li drugi slobodan i ko ima koji primjerak.

</td>
<td width="50%" valign="top">

**💡 Rješenje**

Knjiga i fizički primjerak su odvojene tabele. Posudba se veže za
tačno određeni primjerak (`INV-003`), a ne za naslov.

</td>
</tr>
<tr>
<td valign="top">

**🛡️ Integritet podataka**

Referencijalni integritet na sve veze, pravila validacije, jedinstveni
indeksi i **podatkovni makro** koji blokira dvostruko izdavanje.

</td>
<td valign="top">

**📊 Pregledi**

Aktivne posudbe, kašnjenja, vraćene posudbe, katalog, mjesečna
statistika, historija posudbi i unakrsni (crosstab) upit.

</td>
</tr>
</table>

<div align="center">

| 🗃️ Tabele | 🔎 Upiti | 🪟 Forme | 📑 Izvještaji | ⚙️ Makroi |
|:---:|:---:|:---:|:---:|:---:|
| **5** | **10** | **9** | **5** | **UI + podatkovni** |

</div>

---

## 🗺️ Model podataka

```mermaid
erDiagram
    AUTOR     ||--o{ KNJIGA    : "piše"
    KNJIGA    ||--o{ PRIMJERAK : "ima"
    CITATELJ  ||--o{ POSUDBA   : "posuđuje"
    PRIMJERAK ||--o{ POSUDBA   : "izdaje se kroz"

    AUTOR {
        int  AutorID PK
        text Ime
        text Prezime
    }
    KNJIGA {
        int  KnjigaID PK
        text Naslov
        text ISBN "13 cifara, jedinstven"
        int  GodinaIzdanja "1 do tekuće godine"
        int  AutorID FK
    }
    PRIMJERAK {
        int  PrimjerakID PK
        text InventarniBroj "INV-###, jedinstven"
        int  KnjigaID FK
    }
    CITATELJ {
        int  CitateljID PK
        text Ime
        text Prezime
        text EMail "nije obavezan"
        text ClanskiBroj "CL-###, jedinstven"
    }
    POSUDBA {
        int  PosudbaID PK
        date DatumPosudbe "default Date()"
        date RokPovratka ">= DatumPosudbe"
        date DatumPovratka "NULL = aktivna"
        int  CitateljID FK
        int  PrimjerakID FK
    }
```

<details>
<summary><b>📐 Originalni ER dijagram i veze u Accessu</b></summary>
<br>
<p align="center">
  <img src="dokumentacija/er-dijagram.png" alt="ER dijagram" width="85%"><br><br>
  <img src="dokumentacija/screenshots/03-relacije.png" alt="Veze u Accessu" width="85%">
</p>
</details>

### Normalizacija

- **1NF:** svako polje sadrži jednu vrijednost.
- **2NF:** svi ključevi su jednostavni (AutoNumber), pa djelimičnih zavisnosti nema.
- **3NF:** ime autora je samo u tabeli `Autor`; `Knjiga` čuva samo `AutorID`. Isto važi za čitatelje u posudbama.

---

## 🛡️ Pravila u bazi

| Polje / tabela | Pravilo (Validation Rule) | Poruka |
|---|---|---|
| `Knjiga.ISBN` | `Like "#############"` + jedinstveni indeks | *ISBN mora imati 13 cifara bez crtica* |
| `Knjiga.GodinaIzdanja` | `Between 1 And Year(Date())` | *Unesite godinu izdanja od 1 do tekuće godine* |
| `Primjerak.InventarniBroj` | `Like "INV-###"` + jedinstveni indeks | *Unesite inventarni broj u formatu INV-001* |
| `Citatelj.ClanskiBroj` | `Like "CL-###"`, maska `"CL-"000` | *Unesite članski broj u formatu CL-001* |
| `Citatelj.E-Mail` | `Is Null Or (Like "*?@?*.?*" And Not Like "*[ ,;]*")` | *Unesite validnu E-Mail adresu* |
| `Ime`, `Prezime`, `Naslov` | `Like "*[! ]*"` | *… ne smije biti prazno* |
| `Posudba` (zapis) | `RokPovratka >= DatumPosudbe` i `DatumPovratka Is Null Or >= DatumPosudbe` | *Rok povratka i datum povratka ne mogu biti prije datuma posudbe.* |

### ⚡ Podatkovni makro: provjera dostupnosti

Na tabeli `Posudba`, događaj **Before Change**. Ako se sprema aktivna posudba,
makro traži drugu aktivnu posudbu istog primjerka. Ako je nađe, spremanje se prekida.

```vb
If IsNull([DatumPovratka]) Then
    SetLocalVar TrenutnaPosudba = IIf([IsInsert], 0, [PosudbaID])
    LookUpRecord In Posudba AS P
        Where [P].[PrimjerakID] = [Posudba].[PrimjerakID]
          And IsNull([P].[DatumPovratka])
          And [P].[PosudbaID] <> [TrenutnaPosudba]
        RaiseError 1001, "Ovaj primjerak je vec posudjen"
End If
```

<sub>Originalni XML: [`sql/access/makroi/Posudba_BeforeChange.xml`](sql/access/makroi/Posudba_BeforeChange.xml)</sub>

---

## 🔎 Upiti

Svih 10 upita je izvučeno direktno iz `.accdb` fajla (sistemska tabela `MSysQueries`).

| # | Upit | Vrsta | Šta radi |
|:-:|---|---|---|
| 1 | [`AktivnePosudbe`](sql/access/upiti/01_AktivnePosudbe.sql) | SELECT | Posudbe bez datuma povratka, po roku |
| 2 | [`PosudbeKasne`](sql/access/upiti/02_PosudbeKasne.sql) | SELECT | Aktivne posudbe kojima je rok prošao |
| 3 | [`VracenePousdbe`](sql/access/upiti/03_VracenePousdbe.sql) | SELECT | Završene posudbe, od najnovijeg povrata |
| 4 | [`SlobodniPrimjerci`](sql/access/upiti/04_SlobodniPrimjerci.sql) | Podupit `NOT EXISTS` | Primjerci koji trenutno nisu izdati |
| 5 | [`KatalogKnjiga`](sql/access/upiti/05_KatalogKnjiga.sql) | `LEFT JOIN` + `COUNT` | Naslovi s brojem primjeraka |
| 6 | [`HistorijaPosudbi`](sql/access/upiti/06_HistorijaPosudbi.sql) | Parametarski | Sve posudbe jednog naslova |
| 7 | [`HistorijaPosudbiCitatelja`](sql/access/upiti/07_HistorijaPosudbiCitatelja.sql) | Parametarski | Sve posudbe jednog čitatelja |
| 8 | [`MjesecniPregledPosudbi`](sql/access/upiti/08_MjesecniPregledPosudbi.sql) | Zbirni `GROUP BY` | Broj posudbi po mjesecu |
| 9 | [`NajposudjivanijaKnjiga`](sql/access/upiti/09_NajposudjivanijaKnjiga.sql) | Zbirni `GROUP BY` | Naslovi po broju posudbi |
| 10 | [`PosudbaPoCitatelju`](sql/access/upiti/10_PosudbaPoCitatelju.sql) | Unakrsni `TRANSFORM … PIVOT` | Čitatelji × godine |

<details>
<summary><b>Primjer: slobodni primjerci (podupit)</b></summary>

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
<summary><b>Primjer: unakrsni upit (crosstab)</b></summary>

```sql
TRANSFORM Count(Posudba.PosudbaID) AS CountOfPosudbaID
SELECT Citatelj.ClanskiBroj, Citatelj.Ime, Citatelj.Prezime
FROM Citatelj INNER JOIN Posudba ON Citatelj.CitateljID = Posudba.CitateljID
GROUP BY Citatelj.ClanskiBroj, Citatelj.Ime, Citatelj.Prezime
PIVOT Year([DatumPosudbe]);
```
</details>

---

## 🖼️ Access aplikacija

<table>
<tr>
<td width="50%"><img src="dokumentacija/screenshots/01-prijava.png" alt="Prijava"><p align="center"><sub><b>Prijava</b></sub></p></td>
<td width="50%"><img src="dokumentacija/screenshots/02-glavni-meni.png" alt="Glavni meni"><p align="center"><sub><b>Glavni meni</b></sub></p></td>
</tr>
<tr>
<td><img src="dokumentacija/screenshots/04-forma-knjige.png" alt="Forma Knjige"><p align="center"><sub><b>Knjige s podformom primjeraka</b> (1984 ima dva primjerka)</sub></p></td>
<td><img src="dokumentacija/screenshots/08-provjera-dostupnosti.png" alt="Provjera dostupnosti"><p align="center"><sub><b>Podatkovni makro</b> blokira ponovno izdavanje</sub></p></td>
</tr>
<tr>
<td><img src="dokumentacija/screenshots/07-izvjestaj-kasnjenja.png" alt="Izvještaj kašnjenja"><p align="center"><sub><b>Izvještaj:</b> posudbe koje kasne</sub></p></td>
<td><img src="dokumentacija/screenshots/09-mjesecni-izvjestaj.png" alt="Mjesečni izvještaj"><p align="center"><sub><b>Izvještaj:</b> mjesečne posudbe s <code>=Sum([BrojPosudbi])</code></sub></p></td>
</tr>
</table>

---

## 🌐 Web verzija

U folderu [`docs/`](docs/) je web verzija iste aplikacije, u istom dizajnu kao Access forme
(tamno smeđe zaglavlje, zelena pozadina, pixel-art biblioteka). Napisana je u čistom HTML/CSS/JS,
bez frameworka i bez build koraka.

- 🔐 prijava (`admin` / `admin`) i glavni meni sa statistikom
- 📚 forme **Knjige** (s podformom primjeraka), **Čitatelji** i **Autori**: kretanje kroz zapise, *Novi zapis*, *Spremi*, *Obriši*
- ➕ **Nova posudba** i ↩️ **Povrat knjige**
- 🛡️ ista pravila kao u bazi: validacija polja, jedinstveni indeksi, referencijalni integritet i provjera dostupnosti primjerka
- 📊 svih 5 izvještaja i dodatni upiti, a uz svaki pregled originalni SQL iz Accessa
- 💾 podaci se čuvaju u `localStorage`, uz dugme za vraćanje početnih podataka

<table>
<tr>
<td width="50%"><img src="dokumentacija/web/prijava.png" alt="Web: prijava"></td>
<td width="50%"><img src="dokumentacija/web/knjige.png" alt="Web: knjige"></td>
</tr>
<tr>
<td><img src="dokumentacija/web/provjera-dostupnosti.png" alt="Web: provjera dostupnosti"></td>
<td><img src="dokumentacija/web/izvjestaj-kasnjenja.png" alt="Web: izvještaj"></td>
</tr>
</table>

---

## 🚀 Pokretanje

<details>
<summary><b>SQLite (bez Accessa)</b></summary>

Port cijele baze: tabele, CHECK ograničenja, trigeri umjesto podatkovnog makroa, probni podaci i svi upiti kao pogledi.

```bash
sqlite3 biblioteka.db < sql/sqlite/biblioteka.sql

sqlite3 -header -column biblioteka.db "SELECT * FROM AktivnePosudbe;"
sqlite3 -header -column biblioteka.db "SELECT * FROM MjesecniPregledPosudbi;"
sqlite3 -header -column biblioteka.db "SELECT * FROM HistorijaPosudbi WHERE Naslov = '1984';"
```
</details>

<details>
<summary><b>Web verzija lokalno</b></summary>

Dovoljno je otvoriti `docs/index.html` u pregledniku, ili:

```bash
cd docs && python3 -m http.server 8000
# http://localhost:8000
```
</details>

---

## 📁 Struktura

```text
biblioteka-access/
├── sql/
│   ├── access/
│   │   ├── 01_shema.sql            # tabele, ključevi, indeksi, veze, pravila
│   │   ├── 02_podaci.sql           # probni podaci (95 INSERT naredbi)
│   │   ├── upiti/                  # svih 10 upita + izvori podataka formi
│   │   └── makroi/                 # podatkovni makro (XML)
│   └── sqlite/
│       └── biblioteka.sql          # port koji radi bez Accessa
├── docs/                           # web verzija (GitHub Pages)
│   ├── index.html · style.css · app.js · data.js
│   └── assets/
└── dokumentacija/
    ├── er-dijagram.png
    ├── screenshots/                # Access aplikacija
    └── web/                        # web verzija
```

---

## 📊 Probni podaci

<div align="center">

| Autori | Knjige | Primjerci | Čitatelji | Posudbe | Aktivne | Vraćene |
|:---:|:---:|:---:|:---:|:---:|:---:|:---:|
| 13 | 15 | 20 | 12 | 33 | 7 | 26 |

</div>

Imena čitatelja i e-mail adrese su nasumično generisani i ne pripadaju stvarnim osobama (`citateljN@example.com`).

---

<div align="center">

**Petar Komšić** · PMF Sarajevo, Odsjek za matematičke i kompjuterske nauke

<sub>Izrađeno u Microsoft Accessu · SQL izvučen iz <code>.accdb</code> fajla · web verzija u čistom JavaScriptu</sub>

</div>
