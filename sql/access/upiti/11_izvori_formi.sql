-- Izvori podataka (Row Source) padajućih lista i podforme na formama.
-- Access ih čuva kao skrivene upite (~sq_c...), izvučeni su iz baze.

-- formaKnjige -> padajuća lista Autor
SELECT [Autor].[AutorID], [Autor].[Ime], [Autor].[Prezime]
FROM Autor
ORDER BY [AutorID];

-- formaKnjige -> subformaPrimjerci (veza Master/Child preko KnjigaID)
SELECT * FROM Primjerak WHERE ([__KnjigaID] = KnjigaID);

-- formaNovaPosudba / formaPovratKnjige -> padajuća lista Citatelj
SELECT [Citatelj].[CitateljID], [Citatelj].[Ime], [Citatelj].[Prezime], [Citatelj].[ClanskiBroj]
FROM Citatelj
ORDER BY [Prezime], [Ime];

-- formaNovaPosudba / formaPovratKnjige -> padajuća lista Primjerak
SELECT [Primjerak].[PrimjerakID], [Primjerak].[InventarniBroj]
FROM Primjerak
ORDER BY [InventarniBroj];
