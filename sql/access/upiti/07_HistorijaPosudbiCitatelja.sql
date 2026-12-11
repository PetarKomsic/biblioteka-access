-- Upit:  HistorijaPosudbiCitatelja
-- Vrsta: Parametarski
-- Traži članski broj i prikazuje sve posudbe tog čitatelja.

SELECT Knjiga.Naslov, Primjerak.InventarniBroj, Citatelj.Ime, Citatelj.Prezime,
       Posudba.DatumPosudbe, Posudba.RokPovratka, Posudba.DatumPovratka,
       Citatelj.ClanskiBroj
FROM Knjiga INNER JOIN (Primjerak INNER JOIN (Citatelj INNER JOIN Posudba
    ON Citatelj.CitateljID = Posudba.CitateljID)
    ON Primjerak.PrimjerakID = Posudba.PrimjerakID)
    ON Knjiga.KnjigaID = Primjerak.KnjigaID
WHERE (((Citatelj.ClanskiBroj)=[Unesi clanski broj]))
ORDER BY Posudba.DatumPosudbe DESC;
