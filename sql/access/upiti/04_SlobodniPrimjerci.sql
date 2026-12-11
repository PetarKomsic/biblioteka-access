-- Upit:  SlobodniPrimjerci
-- Vrsta: Podupit (NOT EXISTS)
-- Primjerci za koje trenutno ne postoji aktivna posudba.

SELECT k.Naslov, p.InventarniBroj, p.PrimjerakID
FROM Knjiga AS k INNER JOIN Primjerak AS p ON k.KnjigaID = p.KnjigaID
WHERE NOT EXISTS (
    SELECT * FROM Posudba AS o
    WHERE o.PrimjerakID = p.PrimjerakID
      AND o.DatumPovratka IS NULL
)
ORDER BY k.Naslov, p.InventarniBroj;
