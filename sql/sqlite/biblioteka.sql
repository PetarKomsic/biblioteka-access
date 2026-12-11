-- =====================================================================
--  Biblioteka: SQLite verzija (radi bez Microsoft Accessa)
--
--  Port originalne Access baze: iste tabele, veze,
--  pravila validacije (kao CHECK ograničenja), podatkovni makro
--  (kao trigeri) i svih 10 upita (kao pogledi / VIEW).
--
--  Pokretanje:
--      sqlite3 biblioteka.db < sql/sqlite/biblioteka.sql
--      sqlite3 biblioteka.db "SELECT * FROM AktivnePosudbe;"
-- =====================================================================

PRAGMA foreign_keys = ON;

-- ---------------------------------------------------------------- tabele
CREATE TABLE Autor (
    AutorID   INTEGER PRIMARY KEY AUTOINCREMENT,
    Ime       TEXT NOT NULL CHECK (trim(Ime) <> ''),
    Prezime   TEXT NOT NULL CHECK (trim(Prezime) <> '')
);

CREATE TABLE Knjiga (
    KnjigaID       INTEGER PRIMARY KEY AUTOINCREMENT,
    Naslov         TEXT NOT NULL CHECK (trim(Naslov) <> ''),
    ISBN           TEXT UNIQUE CHECK (ISBN GLOB '[0-9][0-9][0-9][0-9][0-9][0-9][0-9][0-9][0-9][0-9][0-9][0-9][0-9]'),
    GodinaIzdanja  INTEGER CHECK (GodinaIzdanja >= 1),
    AutorID        INTEGER REFERENCES Autor (AutorID)
);

CREATE TABLE Primjerak (
    PrimjerakID     INTEGER PRIMARY KEY AUTOINCREMENT,
    InventarniBroj  TEXT UNIQUE CHECK (InventarniBroj GLOB 'INV-[0-9][0-9][0-9]'),
    KnjigaID        INTEGER REFERENCES Knjiga (KnjigaID)
);

CREATE TABLE Citatelj (
    CitateljID   INTEGER PRIMARY KEY AUTOINCREMENT,
    Ime          TEXT NOT NULL CHECK (trim(Ime) <> ''),
    Prezime      TEXT NOT NULL CHECK (trim(Prezime) <> ''),
    "E-Mail"     TEXT CHECK ("E-Mail" IS NULL OR ("E-Mail" LIKE '%_@_%._%' AND "E-Mail" NOT GLOB '*[ ,;]*')),
    ClanskiBroj  TEXT UNIQUE CHECK (ClanskiBroj GLOB 'CL-[0-9][0-9][0-9]')
);

CREATE TABLE Posudba (
    PosudbaID      INTEGER PRIMARY KEY AUTOINCREMENT,
    DatumPosudbe   TEXT NOT NULL DEFAULT (date('now')),
    DatumPovratka  TEXT,            -- NULL = posudba je još aktivna
    RokPovratka    TEXT NOT NULL,
    CitateljID     INTEGER NOT NULL REFERENCES Citatelj (CitateljID),
    PrimjerakID    INTEGER NOT NULL REFERENCES Primjerak (PrimjerakID),
    CHECK (RokPovratka >= DatumPosudbe),
    CHECK (DatumPovratka IS NULL OR DatumPovratka >= DatumPosudbe)
);

-- Access: Between 1 And Year(Date()). SQLite ne dozvoljava date('now') u CHECK-u,
-- pa gornju granicu godine provjerava triger.
CREATE TRIGGER Knjiga_GodinaIzdanja_INS BEFORE INSERT ON Knjiga
WHEN NEW.GodinaIzdanja > CAST(strftime('%Y','now') AS INTEGER)
BEGIN SELECT RAISE(ABORT, 'Unesite godinu izdanja od 1 do tekuće godine'); END;

CREATE TRIGGER Knjiga_GodinaIzdanja_UPD BEFORE UPDATE OF GodinaIzdanja ON Knjiga
WHEN NEW.GodinaIzdanja > CAST(strftime('%Y','now') AS INTEGER)
BEGIN SELECT RAISE(ABORT, 'Unesite godinu izdanja od 1 do tekuće godine'); END;

-- --------------------------------------- podatkovni makro (Before Change)
-- Isti primjerak ne može imati dvije aktivne posudbe istovremeno.
CREATE TRIGGER Posudba_ProvjeraDostupnosti_INS BEFORE INSERT ON Posudba
WHEN NEW.DatumPovratka IS NULL AND EXISTS (
    SELECT 1 FROM Posudba P
    WHERE P.PrimjerakID = NEW.PrimjerakID AND P.DatumPovratka IS NULL)
BEGIN SELECT RAISE(ABORT, 'Ovaj primjerak je vec posudjen'); END;

CREATE TRIGGER Posudba_ProvjeraDostupnosti_UPD BEFORE UPDATE ON Posudba
WHEN NEW.DatumPovratka IS NULL AND EXISTS (
    SELECT 1 FROM Posudba P
    WHERE P.PrimjerakID = NEW.PrimjerakID AND P.DatumPovratka IS NULL
      AND P.PosudbaID <> OLD.PosudbaID)
BEGIN SELECT RAISE(ABORT, 'Ovaj primjerak je vec posudjen'); END;

-- ------------------------------------------------------------- podaci

-- Autor (13 zapisa)
INSERT INTO Autor (AutorID, Ime, Prezime) VALUES (1, 'F.Scott', 'Fitzgerald');
INSERT INTO Autor (AutorID, Ime, Prezime) VALUES (2, 'Jane', 'Austen');
INSERT INTO Autor (AutorID, Ime, Prezime) VALUES (3, 'George', 'Orwell');
INSERT INTO Autor (AutorID, Ime, Prezime) VALUES (4, 'Mary', 'Shelley');
INSERT INTO Autor (AutorID, Ime, Prezime) VALUES (5, 'Bram', 'Stoker');
INSERT INTO Autor (AutorID, Ime, Prezime) VALUES (6, 'Charlotte', 'Bronte');
INSERT INTO Autor (AutorID, Ime, Prezime) VALUES (7, 'Emily', 'Bronte');
INSERT INTO Autor (AutorID, Ime, Prezime) VALUES (8, 'Charles', 'Dickens');
INSERT INTO Autor (AutorID, Ime, Prezime) VALUES (9, 'Oscar', 'Wilde');
INSERT INTO Autor (AutorID, Ime, Prezime) VALUES (10, 'H. G.', 'Wells');
INSERT INTO Autor (AutorID, Ime, Prezime) VALUES (11, 'F. Scott', 'Fitzgerald');
INSERT INTO Autor (AutorID, Ime, Prezime) VALUES (12, 'Friedrich', 'Nietzsche');
INSERT INTO Autor (AutorID, Ime, Prezime) VALUES (13, 'George', 'Eliot');

-- Knjiga (15 zapisa)
INSERT INTO Knjiga (KnjigaID, Naslov, ISBN, GodinaIzdanja, AutorID) VALUES (2, 'Pride and Prejudice', '9780141439518', 2003, 2);
INSERT INTO Knjiga (KnjigaID, Naslov, ISBN, GodinaIzdanja, AutorID) VALUES (3, 'Emma', '9780141439587', 2003, 2);
INSERT INTO Knjiga (KnjigaID, Naslov, ISBN, GodinaIzdanja, AutorID) VALUES (4, '1984', '9780451524935', 1961, 3);
INSERT INTO Knjiga (KnjigaID, Naslov, ISBN, GodinaIzdanja, AutorID) VALUES (5, 'Animal Farm', '9780451526342', 2004, 3);
INSERT INTO Knjiga (KnjigaID, Naslov, ISBN, GodinaIzdanja, AutorID) VALUES (6, 'Frankenstein', '9780141439471', 2003, 4);
INSERT INTO Knjiga (KnjigaID, Naslov, ISBN, GodinaIzdanja, AutorID) VALUES (7, 'Dracula', '9780141439846', 2003, 5);
INSERT INTO Knjiga (KnjigaID, Naslov, ISBN, GodinaIzdanja, AutorID) VALUES (8, 'Jane Eyre', '9780141441146', 2006, 6);
INSERT INTO Knjiga (KnjigaID, Naslov, ISBN, GodinaIzdanja, AutorID) VALUES (9, 'Wuthering Heights', '9780141439556', 2003, 7);
INSERT INTO Knjiga (KnjigaID, Naslov, ISBN, GodinaIzdanja, AutorID) VALUES (10, 'Great Expectations', '9780141439563', 2003, 8);
INSERT INTO Knjiga (KnjigaID, Naslov, ISBN, GodinaIzdanja, AutorID) VALUES (11, 'The Picture of Dorian Gray', '9780141439570', 2003, 9);
INSERT INTO Knjiga (KnjigaID, Naslov, ISBN, GodinaIzdanja, AutorID) VALUES (12, 'The Time Machine', '9780141439976', 2005, 10);
INSERT INTO Knjiga (KnjigaID, Naslov, ISBN, GodinaIzdanja, AutorID) VALUES (13, 'The Mill on the Floss', '9780141439624', 2003, 13);
INSERT INTO Knjiga (KnjigaID, Naslov, ISBN, GodinaIzdanja, AutorID) VALUES (14, 'The Great Gatsby', '9780141182636', 2000, 11);
INSERT INTO Knjiga (KnjigaID, Naslov, ISBN, GodinaIzdanja, AutorID) VALUES (15, 'Aphorisms on Love and Hate', '9780141397900', 2015, 12);
INSERT INTO Knjiga (KnjigaID, Naslov, ISBN, GodinaIzdanja, AutorID) VALUES (16, 'Sense and Sensibility', '9780141439662', 2003, 2);

-- Primjerak (20 zapisa)
INSERT INTO Primjerak (PrimjerakID, InventarniBroj, KnjigaID) VALUES (1, 'INV-001', 2);
INSERT INTO Primjerak (PrimjerakID, InventarniBroj, KnjigaID) VALUES (2, 'INV-002', 3);
INSERT INTO Primjerak (PrimjerakID, InventarniBroj, KnjigaID) VALUES (3, 'INV-003', 4);
INSERT INTO Primjerak (PrimjerakID, InventarniBroj, KnjigaID) VALUES (4, 'INV-004', 5);
INSERT INTO Primjerak (PrimjerakID, InventarniBroj, KnjigaID) VALUES (5, 'INV-005', 6);
INSERT INTO Primjerak (PrimjerakID, InventarniBroj, KnjigaID) VALUES (6, 'INV-006', 7);
INSERT INTO Primjerak (PrimjerakID, InventarniBroj, KnjigaID) VALUES (7, 'INV-007', 8);
INSERT INTO Primjerak (PrimjerakID, InventarniBroj, KnjigaID) VALUES (8, 'INV-008', 9);
INSERT INTO Primjerak (PrimjerakID, InventarniBroj, KnjigaID) VALUES (9, 'INV-009', 10);
INSERT INTO Primjerak (PrimjerakID, InventarniBroj, KnjigaID) VALUES (10, 'INV-010', 11);
INSERT INTO Primjerak (PrimjerakID, InventarniBroj, KnjigaID) VALUES (11, 'INV-011', 12);
INSERT INTO Primjerak (PrimjerakID, InventarniBroj, KnjigaID) VALUES (12, 'INV-012', 13);
INSERT INTO Primjerak (PrimjerakID, InventarniBroj, KnjigaID) VALUES (13, 'INV-013', 14);
INSERT INTO Primjerak (PrimjerakID, InventarniBroj, KnjigaID) VALUES (14, 'INV-014', 15);
INSERT INTO Primjerak (PrimjerakID, InventarniBroj, KnjigaID) VALUES (15, 'INV-015', 16);
INSERT INTO Primjerak (PrimjerakID, InventarniBroj, KnjigaID) VALUES (16, 'INV-016', 2);
INSERT INTO Primjerak (PrimjerakID, InventarniBroj, KnjigaID) VALUES (17, 'INV-017', 3);
INSERT INTO Primjerak (PrimjerakID, InventarniBroj, KnjigaID) VALUES (18, 'INV-018', 4);
INSERT INTO Primjerak (PrimjerakID, InventarniBroj, KnjigaID) VALUES (19, 'INV-019', 5);
INSERT INTO Primjerak (PrimjerakID, InventarniBroj, KnjigaID) VALUES (20, 'INV-020', 6);

-- Citatelj (12 zapisa)
INSERT INTO Citatelj (CitateljID, Ime, Prezime, "E-Mail", ClanskiBroj) VALUES (1, 'Amar', 'Hodzic', 'citatelj1@example.com', 'CL-001');
INSERT INTO Citatelj (CitateljID, Ime, Prezime, "E-Mail", ClanskiBroj) VALUES (2, 'Lejla', 'Basic', 'citatelj2@example.com', 'CL-002');
INSERT INTO Citatelj (CitateljID, Ime, Prezime, "E-Mail", ClanskiBroj) VALUES (3, 'Ivan', 'Maric', 'citatelj3@example.com', 'CL-003');
INSERT INTO Citatelj (CitateljID, Ime, Prezime, "E-Mail", ClanskiBroj) VALUES (4, 'Sara', 'Milic', 'citatelj4@example.com', 'CL-004');
INSERT INTO Citatelj (CitateljID, Ime, Prezime, "E-Mail", ClanskiBroj) VALUES (5, 'Ema', 'Kovacevic', 'citatelj5@example.com', 'CL-005');
INSERT INTO Citatelj (CitateljID, Ime, Prezime, "E-Mail", ClanskiBroj) VALUES (6, 'Luka', 'Knezovic', 'citatelj6@example.com', 'CL-006');
INSERT INTO Citatelj (CitateljID, Ime, Prezime, "E-Mail", ClanskiBroj) VALUES (7, 'Hana', 'Softic', 'citatelj7@example.com', 'CL-007');
INSERT INTO Citatelj (CitateljID, Ime, Prezime, "E-Mail", ClanskiBroj) VALUES (8, 'Adnan', 'Kadic', 'citatelj8@example.com', 'CL-008');
INSERT INTO Citatelj (CitateljID, Ime, Prezime, "E-Mail", ClanskiBroj) VALUES (9, 'Mia', 'Juric', 'citatelj9@example.com', 'CL-009');
INSERT INTO Citatelj (CitateljID, Ime, Prezime, "E-Mail", ClanskiBroj) VALUES (10, 'Nina', 'Vukovic', 'citatelj10@example.com', 'CL-010');
INSERT INTO Citatelj (CitateljID, Ime, Prezime, "E-Mail", ClanskiBroj) VALUES (11, 'Tarik', 'Begic', 'citatelj11@example.com', 'CL-011');
INSERT INTO Citatelj (CitateljID, Ime, Prezime, "E-Mail", ClanskiBroj) VALUES (12, 'Iva', 'Markovic', 'citatelj12@example.com', 'CL-012');

-- Posudba (33 zapisa)
INSERT INTO Posudba (PosudbaID, DatumPosudbe, DatumPovratka, RokPovratka, CitateljID, PrimjerakID) VALUES (1, '2026-09-08', '2026-09-13', '2026-09-22', 1, 1);
INSERT INTO Posudba (PosudbaID, DatumPosudbe, DatumPovratka, RokPovratka, CitateljID, PrimjerakID) VALUES (2, '2026-09-10', '2026-09-16', '2026-09-24', 2, 2);
INSERT INTO Posudba (PosudbaID, DatumPosudbe, DatumPovratka, RokPovratka, CitateljID, PrimjerakID) VALUES (3, '2026-09-12', '2026-09-19', '2026-09-26', 3, 3);
INSERT INTO Posudba (PosudbaID, DatumPosudbe, DatumPovratka, RokPovratka, CitateljID, PrimjerakID) VALUES (4, '2026-09-14', '2026-09-22', '2026-09-28', 4, 4);
INSERT INTO Posudba (PosudbaID, DatumPosudbe, DatumPovratka, RokPovratka, CitateljID, PrimjerakID) VALUES (5, '2026-09-16', '2026-09-25', '2026-09-30', 5, 5);
INSERT INTO Posudba (PosudbaID, DatumPosudbe, DatumPovratka, RokPovratka, CitateljID, PrimjerakID) VALUES (6, '2026-09-18', '2026-09-28', '2026-10-02', 6, 6);
INSERT INTO Posudba (PosudbaID, DatumPosudbe, DatumPovratka, RokPovratka, CitateljID, PrimjerakID) VALUES (7, '2026-09-20', '2026-10-01', '2026-10-04', 7, 7);
INSERT INTO Posudba (PosudbaID, DatumPosudbe, DatumPovratka, RokPovratka, CitateljID, PrimjerakID) VALUES (8, '2026-09-22', '2026-10-04', '2026-10-06', 8, 8);
INSERT INTO Posudba (PosudbaID, DatumPosudbe, DatumPovratka, RokPovratka, CitateljID, PrimjerakID) VALUES (9, '2026-09-24', '2026-10-07', '2026-10-08', 9, 9);
INSERT INTO Posudba (PosudbaID, DatumPosudbe, DatumPovratka, RokPovratka, CitateljID, PrimjerakID) VALUES (10, '2026-09-26', '2026-10-10', '2026-10-10', 10, 10);
INSERT INTO Posudba (PosudbaID, DatumPosudbe, DatumPovratka, RokPovratka, CitateljID, PrimjerakID) VALUES (11, '2026-09-28', '2026-10-13', '2026-10-12', 11, 11);
INSERT INTO Posudba (PosudbaID, DatumPosudbe, DatumPovratka, RokPovratka, CitateljID, PrimjerakID) VALUES (12, '2026-09-30', '2026-10-16', '2026-10-14', 12, 12);
INSERT INTO Posudba (PosudbaID, DatumPosudbe, DatumPovratka, RokPovratka, CitateljID, PrimjerakID) VALUES (13, '2026-10-02', '2026-10-07', '2026-10-16', 1, 13);
INSERT INTO Posudba (PosudbaID, DatumPosudbe, DatumPovratka, RokPovratka, CitateljID, PrimjerakID) VALUES (14, '2026-10-04', '2026-10-10', '2026-10-18', 2, 14);
INSERT INTO Posudba (PosudbaID, DatumPosudbe, DatumPovratka, RokPovratka, CitateljID, PrimjerakID) VALUES (15, '2026-10-06', '2026-10-13', '2026-10-20', 3, 15);
INSERT INTO Posudba (PosudbaID, DatumPosudbe, DatumPovratka, RokPovratka, CitateljID, PrimjerakID) VALUES (16, '2026-10-08', '2026-10-16', '2026-10-22', 4, 16);
INSERT INTO Posudba (PosudbaID, DatumPosudbe, DatumPovratka, RokPovratka, CitateljID, PrimjerakID) VALUES (17, '2026-10-10', '2026-10-19', '2026-10-24', 5, 17);
INSERT INTO Posudba (PosudbaID, DatumPosudbe, DatumPovratka, RokPovratka, CitateljID, PrimjerakID) VALUES (18, '2026-10-12', '2026-10-22', '2026-10-26', 6, 18);
INSERT INTO Posudba (PosudbaID, DatumPosudbe, DatumPovratka, RokPovratka, CitateljID, PrimjerakID) VALUES (19, '2026-10-14', '2026-10-25', '2026-10-28', 7, 19);
INSERT INTO Posudba (PosudbaID, DatumPosudbe, DatumPovratka, RokPovratka, CitateljID, PrimjerakID) VALUES (20, '2026-10-16', '2026-10-28', '2026-10-30', 8, 20);
INSERT INTO Posudba (PosudbaID, DatumPosudbe, DatumPovratka, RokPovratka, CitateljID, PrimjerakID) VALUES (21, '2026-10-18', '2026-10-31', '2026-11-01', 9, 1);
INSERT INTO Posudba (PosudbaID, DatumPosudbe, DatumPovratka, RokPovratka, CitateljID, PrimjerakID) VALUES (22, '2026-10-20', '2026-11-03', '2026-11-03', 10, 2);
INSERT INTO Posudba (PosudbaID, DatumPosudbe, DatumPovratka, RokPovratka, CitateljID, PrimjerakID) VALUES (23, '2026-10-22', '2026-11-06', '2026-11-05', 11, 3);
INSERT INTO Posudba (PosudbaID, DatumPosudbe, DatumPovratka, RokPovratka, CitateljID, PrimjerakID) VALUES (24, '2026-10-24', '2026-11-09', '2026-11-07', 12, 4);
INSERT INTO Posudba (PosudbaID, DatumPosudbe, DatumPovratka, RokPovratka, CitateljID, PrimjerakID) VALUES (25, '2026-10-30', '2026-11-27', '2026-11-13', 1, 5);
INSERT INTO Posudba (PosudbaID, DatumPosudbe, DatumPovratka, RokPovratka, CitateljID, PrimjerakID) VALUES (26, '2026-10-29', NULL, '2026-11-12', 2, 6);
INSERT INTO Posudba (PosudbaID, DatumPosudbe, DatumPovratka, RokPovratka, CitateljID, PrimjerakID) VALUES (27, '2026-10-28', NULL, '2026-11-11', 3, 7);
INSERT INTO Posudba (PosudbaID, DatumPosudbe, DatumPovratka, RokPovratka, CitateljID, PrimjerakID) VALUES (28, '2026-10-27', NULL, '2026-11-10', 4, 8);
INSERT INTO Posudba (PosudbaID, DatumPosudbe, DatumPovratka, RokPovratka, CitateljID, PrimjerakID) VALUES (29, '2026-11-15', NULL, '2026-11-29', 5, 9);
INSERT INTO Posudba (PosudbaID, DatumPosudbe, DatumPovratka, RokPovratka, CitateljID, PrimjerakID) VALUES (30, '2026-11-14', NULL, '2026-11-28', 6, 10);
INSERT INTO Posudba (PosudbaID, DatumPosudbe, DatumPovratka, RokPovratka, CitateljID, PrimjerakID) VALUES (31, '2026-11-13', NULL, '2026-11-27', 7, 11);
INSERT INTO Posudba (PosudbaID, DatumPosudbe, DatumPovratka, RokPovratka, CitateljID, PrimjerakID) VALUES (32, '2026-11-12', NULL, '2026-11-26', 8, 12);
INSERT INTO Posudba (PosudbaID, DatumPosudbe, DatumPovratka, RokPovratka, CitateljID, PrimjerakID) VALUES (39, '2026-11-13', '2026-12-04', '2026-11-18', 11, 2);

-- --------------------------------------------------- upiti (pogledi)
CREATE VIEW AktivnePosudbe AS
SELECT Po.PosudbaID, Po.CitateljID, Po.PrimjerakID, Po.RokPovratka,
       C.Ime, C.Prezime, K.Naslov, Pr.InventarniBroj, Po.DatumPovratka
FROM Posudba Po
JOIN Citatelj  C  ON C.CitateljID   = Po.CitateljID
JOIN Primjerak Pr ON Pr.PrimjerakID = Po.PrimjerakID
JOIN Knjiga    K  ON K.KnjigaID     = Pr.KnjigaID
WHERE Po.DatumPovratka IS NULL
ORDER BY Po.RokPovratka;

CREATE VIEW PosudbeKasne AS
SELECT Po.PosudbaID, Po.CitateljID, Po.PrimjerakID, Po.RokPovratka,
       C.Ime, C.Prezime, K.Naslov, Pr.InventarniBroj
FROM Posudba Po
JOIN Citatelj  C  ON C.CitateljID   = Po.CitateljID
JOIN Primjerak Pr ON Pr.PrimjerakID = Po.PrimjerakID
JOIN Knjiga    K  ON K.KnjigaID     = Pr.KnjigaID
WHERE Po.RokPovratka < date('now') AND Po.DatumPovratka IS NULL
ORDER BY Po.RokPovratka;

CREATE VIEW VracenePosudbe AS
SELECT Po.PosudbaID, Po.CitateljID, Po.PrimjerakID, Po.RokPovratka,
       C.Ime, C.Prezime, K.Naslov, Pr.InventarniBroj, Po.DatumPovratka
FROM Posudba Po
JOIN Citatelj  C  ON C.CitateljID   = Po.CitateljID
JOIN Primjerak Pr ON Pr.PrimjerakID = Po.PrimjerakID
JOIN Knjiga    K  ON K.KnjigaID     = Pr.KnjigaID
WHERE Po.DatumPovratka IS NOT NULL
ORDER BY Po.DatumPovratka DESC;

CREATE VIEW SlobodniPrimjerci AS
SELECT k.Naslov, p.InventarniBroj, p.PrimjerakID
FROM Knjiga k JOIN Primjerak p ON k.KnjigaID = p.KnjigaID
WHERE NOT EXISTS (SELECT 1 FROM Posudba o
                  WHERE o.PrimjerakID = p.PrimjerakID AND o.DatumPovratka IS NULL)
ORDER BY k.Naslov, p.InventarniBroj;

CREATE VIEW KatalogKnjiga AS
SELECT k.Naslov, k.ISBN, k.GodinaIzdanja, COUNT(p.PrimjerakID) AS BrojPrimjeraka
FROM Knjiga k LEFT JOIN Primjerak p ON k.KnjigaID = p.KnjigaID
GROUP BY k.KnjigaID, k.Naslov, k.ISBN, k.GodinaIzdanja
ORDER BY k.Naslov;

-- Parametarski upiti: SQLite pogled ne prima parametar, pa pogled vraća
-- sve posudbe, a filtrira se u WHERE pri pozivu, npr.:
--   SELECT * FROM HistorijaPosudbi WHERE Naslov = '1984';
--   SELECT * FROM HistorijaPosudbiCitatelja WHERE ClanskiBroj = 'CL-003';
CREATE VIEW HistorijaPosudbi AS
SELECT K.Naslov, Pr.InventarniBroj, C.Ime, C.Prezime,
       Po.DatumPosudbe, Po.RokPovratka, Po.DatumPovratka
FROM Posudba Po
JOIN Citatelj  C  ON C.CitateljID   = Po.CitateljID
JOIN Primjerak Pr ON Pr.PrimjerakID = Po.PrimjerakID
JOIN Knjiga    K  ON K.KnjigaID     = Pr.KnjigaID
ORDER BY Po.DatumPosudbe DESC;

CREATE VIEW HistorijaPosudbiCitatelja AS
SELECT K.Naslov, Pr.InventarniBroj, C.Ime, C.Prezime,
       Po.DatumPosudbe, Po.RokPovratka, Po.DatumPovratka, C.ClanskiBroj
FROM Posudba Po
JOIN Citatelj  C  ON C.CitateljID   = Po.CitateljID
JOIN Primjerak Pr ON Pr.PrimjerakID = Po.PrimjerakID
JOIN Knjiga    K  ON K.KnjigaID     = Pr.KnjigaID
ORDER BY Po.DatumPosudbe DESC;

CREATE VIEW MjesecniPregledPosudbi AS
SELECT CAST(strftime('%Y', DatumPosudbe) AS INTEGER) AS Godina,
       CAST(strftime('%m', DatumPosudbe) AS INTEGER) AS Mjesec,
       COUNT(PosudbaID) AS BrojPosudbi
FROM Posudba
GROUP BY Godina, Mjesec
ORDER BY Godina DESC, Mjesec DESC;

CREATE VIEW NajposudjivanijaKnjiga AS
SELECT K.Naslov, COUNT(Po.PosudbaID) AS BrojPosudbi
FROM Knjiga K
JOIN Primjerak Pr ON Pr.KnjigaID    = K.KnjigaID
JOIN Posudba   Po ON Po.PrimjerakID = Pr.PrimjerakID
GROUP BY K.Naslov, K.KnjigaID
ORDER BY BrojPosudbi DESC;

-- Unakrsni upit: SQLite nema TRANSFORM/PIVOT, pa se godine pretvaraju
-- u kolone uslovnim brojanjem. Ovdje je samo 2026, jer su sve posudbe iz nje.
CREATE VIEW PosudbaPoCitatelju AS
SELECT C.ClanskiBroj, C.Ime, C.Prezime,
       SUM(CASE WHEN strftime('%Y', Po.DatumPosudbe) = '2026' THEN 1 ELSE 0 END) AS "2026"
FROM Citatelj C
JOIN Posudba Po ON Po.CitateljID = C.CitateljID
GROUP BY C.ClanskiBroj, C.Ime, C.Prezime;
