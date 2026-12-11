-- Upit:  PosudbeKasne
-- Vrsta: Operativni (SELECT)
-- Aktivne posudbe kojima je rok povratka prošao.

SELECT Posudba.PosudbaID, Posudba.CitateljID, Posudba.PrimjerakID,
       Posudba.RokPovratka, Citatelj.Ime, Citatelj.Prezime,
       Knjiga.Naslov, Primjerak.InventarniBroj
FROM Knjiga INNER JOIN (Primjerak INNER JOIN (Citatelj INNER JOIN Posudba
    ON Citatelj.CitateljID = Posudba.CitateljID)
    ON Primjerak.PrimjerakID = Posudba.PrimjerakID)
    ON Knjiga.KnjigaID = Primjerak.KnjigaID
WHERE (((Posudba.RokPovratka)<Date()) AND ((Posudba.DatumPovratka) Is Null))
ORDER BY Posudba.RokPovratka;
