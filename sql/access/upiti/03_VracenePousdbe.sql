-- Upit:  VracenePousdbe
-- Vrsta: Operativni (SELECT)
-- Završene posudbe, od najnovijeg povrata.
-- (Naziv upita u bazi je "VracenePousdbe", s tipfelerom, i ostavljen je takav.)

SELECT Posudba.PosudbaID, Posudba.CitateljID, Posudba.PrimjerakID,
       Posudba.RokPovratka, Citatelj.Ime, Citatelj.Prezime,
       Knjiga.Naslov, Primjerak.InventarniBroj, Posudba.DatumPovratka
FROM Knjiga INNER JOIN (Primjerak INNER JOIN (Citatelj INNER JOIN Posudba
    ON Citatelj.CitateljID = Posudba.CitateljID)
    ON Primjerak.PrimjerakID = Posudba.PrimjerakID)
    ON Knjiga.KnjigaID = Primjerak.KnjigaID
WHERE (((Posudba.DatumPovratka) Is Not Null))
ORDER BY Posudba.DatumPovratka DESC;
