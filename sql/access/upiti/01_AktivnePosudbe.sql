-- Upit:  AktivnePosudbe
-- Vrsta: Operativni (SELECT)
-- Sve posudbe kojima datum povratka još nije upisan, poredane po roku povratka.

SELECT Posudba.PosudbaID, Posudba.CitateljID, Posudba.PrimjerakID,
       Posudba.RokPovratka, Citatelj.Ime, Citatelj.Prezime,
       Knjiga.Naslov, Primjerak.InventarniBroj, Posudba.DatumPovratka
FROM Knjiga INNER JOIN (Primjerak INNER JOIN (Citatelj INNER JOIN Posudba
    ON Citatelj.CitateljID = Posudba.CitateljID)
    ON Primjerak.PrimjerakID = Posudba.PrimjerakID)
    ON Knjiga.KnjigaID = Primjerak.KnjigaID
WHERE (((Posudba.DatumPovratka) Is Null))
ORDER BY Posudba.RokPovratka;
