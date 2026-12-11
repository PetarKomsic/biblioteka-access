-- Upit:  NajposudjivanijaKnjiga
-- Vrsta: Zbirni (GROUP BY)
-- Broj posudbi po naslovu (zbir svih primjeraka), od najposuđivanijeg.

SELECT Knjiga.Naslov, Count(Posudba.PosudbaID) AS BrojPosudbi
FROM Knjiga INNER JOIN (Primjerak INNER JOIN Posudba
    ON Primjerak.PrimjerakID = Posudba.PrimjerakID)
    ON Knjiga.KnjigaID = Primjerak.KnjigaID
GROUP BY Knjiga.Naslov, Knjiga.KnjigaID
ORDER BY Count(Posudba.PosudbaID) DESC;
