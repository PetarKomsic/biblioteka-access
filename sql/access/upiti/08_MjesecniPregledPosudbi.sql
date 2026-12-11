-- Upit:  MjesecniPregledPosudbi
-- Vrsta: Zbirni (GROUP BY)
-- Broj posudbi po godini i mjesecu izdavanja. Izvor za izvještaj Mjesečne posudbe.

SELECT Year([DatumPosudbe]) AS Godina, Month([DatumPosudbe]) AS Mjesec,
       Count(Posudba.PosudbaID) AS BrojPosudbi
FROM Posudba
GROUP BY Year([DatumPosudbe]), Month([DatumPosudbe])
ORDER BY Year([DatumPosudbe]) DESC, Month([DatumPosudbe]) DESC;
