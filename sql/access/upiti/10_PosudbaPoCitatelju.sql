-- Upit:  PosudbaPoCitatelju
-- Vrsta: Unakrsni (TRANSFORM / PIVOT)
-- Redovi su čitatelji, kolone godine, a u presjeku je broj posudbi.

TRANSFORM Count(Posudba.PosudbaID) AS CountOfPosudbaID
SELECT Citatelj.ClanskiBroj, Citatelj.Ime, Citatelj.Prezime
FROM Citatelj INNER JOIN Posudba ON Citatelj.CitateljID = Posudba.CitateljID
GROUP BY Citatelj.ClanskiBroj, Citatelj.Ime, Citatelj.Prezime
PIVOT Year([DatumPosudbe]);
