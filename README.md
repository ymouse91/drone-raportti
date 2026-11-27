# Drone – raporttigeneraattori

**[Avaa raporttigeneraattori](https://ymouse91.github.io/drone-raportti/)**

Työkalu fyysisen Drone-lautapelin raporttien arvontaan ja tulostamiseen. Pelaamiseen tarvitaan pelilauta, karttamerkit, viestikortit ja ratkaisukortti.

- **Helppo:** ilman lentokieltoalueita ja portaaleja.
- **Keskitaso ja Haastava:** neljä lentokieltoaluetta.
- **Vaikea:** neljä lentokieltoaluetta ja portaalipari; mobiiliarvonnan vaikeusraja on 5500.
- Raportissa on neljä tavallista etsintää, Karttavirhe ja Häiriösignaali.
- Ratkaisut näytetään painetun ratkaisukortin 314160 avainkoodeina.
- Tulosta raportti yhdelle A4-arkille selaimen tulostustoiminnolla.
- Arvonta ja tallennettu raportti toimivat offline-tilassa ensimmäisen latauksen ja offline-aineiston tallentumisen jälkeen.

iPadilla ja iPhonella asennus: **Safari → Jaa → Lisää Koti-valikkoon**. Kotinäytön nimi on **Drone-raportti**.

## Paikallinen käyttö

Käynnistä repositorion juuresta `python -m http.server 8771` ja avaa `http://localhost:8771/`. Sovellus on staattinen. Se ei tarvitse palvelinpuolen ohjelmistoa tai asennettavia JavaScript-kirjastoja.

Raporttilinkin `siemen` ja `taso` toistavat saman arvonnan tällä generaattoriversiolla, esimerkiksi `?siemen=1&taso=easy`.

## Ylläpito ja julkaisu

GitHub Pages julkaisee `main`-haaran juuren. `.nojekyll` säilyttää tiedostot sellaisinaan. Manifestin ja service workerin soveltamisala on tämän repositorion julkaisuosoite.

`generator.js`, `rules.js`, `difficulty.js`, `levels.js` ja `data.js` sisältävät arvonnan, säännöt ja pisteytyksen. `landmarks.js`, `terrain-art.js` ja `icons/` sisältävät kuvituksen.

Päivitä `sw.js`-tiedoston välimuistin versionumero, kun julkaiset muuttuneita tiedostoja. Lisää uudet offline-tiedostot `FILES`-luetteloon ja poista sieltä poistettujen tiedostojen nimet. Kaikkien luettelon tiedostojen pitää olla mukana julkaisussa.

Tarkistus: `node scripts/test_mobile_levels.cjs`. Koe arpoo raportin kaikilla neljällä tasolla ja tarkistaa reitit, viestiehdot, 24 yksikäsitteistä ratkaisua ja ratkaisukortin avainkoodit riippumattomalla laskennalla.
