-- Upit:  HistorijaPosudbi
-- Vrsta: Parametarski
-- Traži naslov knjige i prikazuje posudbe svih njenih primjeraka, od najnovije.

SELECT Knjiga.Naslov, Primjerak.InventarniBroj, Citatelj.Ime, Citatelj.Prezime,
       Posudba.DatumPosudbe, Posudba.RokPovratka, Posudba.DatumPovratka
FROM Knjiga INNER JOIN (Primjerak INNER JOIN (Citatelj INNER JOIN Posudba
    ON Citatelj.CitateljID = Posudba.CitateljID)
    ON Primjerak.PrimjerakID = Posudba.PrimjerakID)
    ON Knjiga.KnjigaID = Primjerak.KnjigaID
WHERE (((Knjiga.Naslov)=[Unesi naslov knjige]))
ORDER BY Posudba.DatumPosudbe DESC;
