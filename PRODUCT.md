# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Primarni: poslodavci i ljudi koji pregledavaju Petrov portfolio (inferred from interview). Otvaraju demo da brzo vide da je baza stvarno osmišljena i da radi. Sekundarno: profesor/komisija predmeta KN220 Baze podataka, PMF Sarajevo.

## Product Purpose
Web verzija seminarskog rada: Access aplikacija za upravljanje bibliotekom (knjige, primjerci, čitatelji, posudbe, izvještaji). Uspjeh: posjetilac u minuti shvati model podataka, isproba posudbu i povrat i vidi originalni SQL iza svakog izvještaja.

## Positioning
Pravi relacioni model (Knjiga odvojena od Primjerka, podatkovni makro protiv dvostruke posudbe) sa SQL-om izvučenim iz stvarne .accdb baze, pokrenut u pregledniku bez servera.

## Operating Context
Statična stranica na GitHub Pages (docs/), vanilla JS, podaci u localStorage. Jezik: bosanski.

## Capabilities and Constraints
Funkcije i tekstovi ostaju kakvi jesu; mijenja se samo izgled. Prijava admin/admin ostaje. Pozadina prijave i glavnog menija je Minecraft bookshelf tekstura (assets/bookshelf.png), popločana i oštra (pixelated).

## Brand Commitments
Naziv "Biblioteka". Minecraft bookshelf tekstura kao pozadina je binding (izbor korisnika, 2026-12-12).

## Evidence on Hand
docs/assets/er-dijagram.png, relacije.png, bookshelf.png (16×16 tekstura uvećana na 256 px); library-bg.jpg ostaje samo kao logo u README; SQL u sql/; screenshotovi u dokumentacija/.

## Product Principles
- SQL i model podataka su zvijezda, ne ukras.
- Tačnost iznad efekta: svaki prikaz odgovara upitu iza njega.
- Radi bez servera, bez naloga, bez instalacije.
