-- Upit:  KatalogKnjiga
-- Vrsta: Zbirni (LEFT JOIN + COUNT)
-- Svi naslovi s brojem evidentiranih primjeraka. LEFT JOIN zadržava i naslove bez ijednog primjerka.

SELECT k.Naslov, k.ISBN, k.GodinaIzdanja, Count(p.PrimjerakID) AS BrojPrimjeraka
FROM Knjiga AS k LEFT JOIN Primjerak AS p ON k.KnjigaID = p.KnjigaID
GROUP BY k.KnjigaID, k.Naslov, k.ISBN, k.GodinaIzdanja
ORDER BY k.Naslov;
