-- =====================================================================
--  Biblioteka: shema baze (Microsoft Access / Jet SQL)
--  Izvučeno iz originalne Access baze (.accdb)
--
--  Access ne čuva DDL kao tekst. Ova skripta je rekonstrukcija
--  tabela, ključeva, indeksa i veza iz sistemskih tabela baze
--  (MSysObjects, MSysRelationships i svojstava polja).
--
--  Pravila validacije (Validation Rule / Validation Text) i maske unosa
--  u Accessu se postavljaju kao svojstva polja, a ne kroz DDL. Zato su
--  ispod navedena kao komentari, tačno onako kako su zapisana u bazi.
-- =====================================================================


-- ---------------------------------------------------------------------
--  Autor
-- ---------------------------------------------------------------------
CREATE TABLE Autor (
    AutorID   AUTOINCREMENT CONSTRAINT PK_Autor PRIMARY KEY,
    Ime       TEXT(255),
    Prezime   TEXT(255)
);
-- Ime     Validation Rule: Like "*[! ]*"   Text: "Ime ne smije biti prazno"
-- Prezime Validation Rule: Like "*[! ]*"   Text: "Prezime ne smije biti prazno"


-- ---------------------------------------------------------------------
--  Knjiga
-- ---------------------------------------------------------------------
CREATE TABLE Knjiga (
    KnjigaID       AUTOINCREMENT CONSTRAINT PK_Knjiga PRIMARY KEY,
    Naslov         TEXT(255),
    ISBN           TEXT(13),
    GodinaIzdanja  LONG,
    AutorID        LONG,
    CONSTRAINT UQ_Knjiga_ISBN UNIQUE (ISBN)
);
-- Naslov        Validation Rule: Like "*[! ]*"
--               Text: "Naslov ne smije biti prazan"
-- ISBN          Validation Rule: Like "#############"
--               Text: "ISBN mora imati 13 cifara bez crtica"
-- GodinaIzdanja Validation Rule: Between 1 And Year(Date())
--               Text: "Unesite godinu izdanja od 1 do tekuće godine"
-- AutorID       Lookup (Combo Box):
--               SELECT [Autor].[AutorID], [Autor].[Ime], [Autor].[Prezime] FROM Autor;


-- ---------------------------------------------------------------------
--  Primjerak (fizička kopija knjige)
-- ---------------------------------------------------------------------
CREATE TABLE Primjerak (
    PrimjerakID     AUTOINCREMENT CONSTRAINT PK_Primjerak PRIMARY KEY,
    InventarniBroj  TEXT(255),
    KnjigaID        LONG,
    CONSTRAINT UQ_Primjerak_InventarniBroj UNIQUE (InventarniBroj)
);
-- InventarniBroj Validation Rule: Like "INV-###"
--                Text: "Unesite inventarni broj u formatu INV-001"


-- ---------------------------------------------------------------------
--  Citatelj
-- ---------------------------------------------------------------------
CREATE TABLE Citatelj (
    CitateljID   AUTOINCREMENT CONSTRAINT PK_Citatelj PRIMARY KEY,
    Ime          TEXT(255),
    Prezime      TEXT(255),
    [E-Mail]     TEXT(255),
    ClanskiBroj  TEXT(255),
    CONSTRAINT UQ_Citatelj_ClanskiBroj UNIQUE (ClanskiBroj)
);
-- Ime         Validation Rule: Like "*[! ]*"
-- Prezime     Validation Rule: Like "*[! ]*"
-- E-Mail      Validation Rule: Is Null Or ((Like "*?@?*.?*") And (Not Like "*[ ,;]*"))
--             Text: "Unesite validnu E-Mail adresu"
-- ClanskiBroj Validation Rule: Like "CL-###"
--             Input Mask:      "CL-"000;0;_
--             Text: "Unesite članski broj u formatu CL-001"


-- ---------------------------------------------------------------------
--  Posudba (jedno izdavanje jednog primjerka)
-- ---------------------------------------------------------------------
CREATE TABLE Posudba (
    PosudbaID      AUTOINCREMENT CONSTRAINT PK_Posudba PRIMARY KEY,
    DatumPosudbe   DATETIME,
    DatumPovratka  DATETIME,   -- NULL = posudba je još aktivna
    RokPovratka    DATETIME,
    CitateljID     LONG,
    PrimjerakID    LONG
);
-- DatumPosudbe  Default Value: Date()
-- Validacija zapisa (Table Validation Rule):
--   ([RokPovratka]>=[DatumPosudbe]) And
--   ([DatumPovratka] Is Null Or [DatumPovratka]>=[DatumPosudbe])
--   Text: "Rok povratka i datum povratka ne mogu biti prije datuma posudbe."
--
-- Podatkovni makro Before Change (provjera da primjerak nije već izdat):
--   vidi sql/access/makroi/Posudba_BeforeChange.xml


-- ---------------------------------------------------------------------
--  Veze (referencijalni integritet uključen, kaskade isključene)
-- ---------------------------------------------------------------------
ALTER TABLE Knjiga
    ADD CONSTRAINT AutorKnjiga
    FOREIGN KEY (AutorID) REFERENCES Autor (AutorID);

ALTER TABLE Primjerak
    ADD CONSTRAINT KnjigaPrimjerak
    FOREIGN KEY (KnjigaID) REFERENCES Knjiga (KnjigaID);

ALTER TABLE Posudba
    ADD CONSTRAINT CitateljPosudba
    FOREIGN KEY (CitateljID) REFERENCES Citatelj (CitateljID);

ALTER TABLE Posudba
    ADD CONSTRAINT PrimjerakPosudba
    FOREIGN KEY (PrimjerakID) REFERENCES Primjerak (PrimjerakID);
