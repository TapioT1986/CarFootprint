# AutonKulut.fi – tehdyt kohdat (arkisto)

Kehityssuunnitelman valmiiden kohtien alkuperäiset tekstit, siirretty tänne ROADMAP.md:stä 19.12.2026. Numerot ovat samat kuin
koodin kommenteissa ja CLAUDE.md:ssä. Tekstit kuvaavat tilannetta kirjoitushetkellä: ajantasainen suunnitelma ja kesken jääneet osat
ovat tiedostossa [ROADMAP.md](../ROADMAP.md), ja laskurin nykyinen toiminta on kuvattu CLAUDE.md:ssä ja sivun perusteluissa.

## Lähtökohta 18.11.2026 (versio 0.63)

Laadittu 18.11.2026 (versio 0.63). Pohjana ulkoinen arvio (ChatGPT, 18.11.2026) ja Clauden oma arvio koodista.
Suunnitelma elää: merkitse tehdyt kohdat ja päivitä järjestystä tarpeen mukaan.

Laskentaa ja lähteitä on jo paljon: todellinen kulutus, arvonalenema, rahoitus, verot, vakuutukset, huolto,
päästöt, toimintasäde, kääntöpisteet, oma auto, kaupunki- ja maantieajo. Seuraavaksi ei kannata lisätä uusia
asetuksia vaan tehdä olemassa olevasta luotettavampi ja helpompi ymmärtää. Kolme pääsuuntaa:

1. **Varmista, että luvut ovat oikein** (laskennan omat testit).
2. **Tee laskurista päätöstyökalu** (pidä nykyinen auto vai vaihda).
3. **Näytä epävarmuus rehellisesti** (arvonalenema ja korjaukset, ei vain energian hinta).

Periaatteet pysyvät: AGPL, avoimet lähteet suorine linkkeineen, epäedullisempi oletus kun on valittava,
ei mainoksia eikä seurantaa, tiedot vain käyttäjän selaimessa.

## Arvion kohdat Clauden näkökulmasta

| Arvion väite | Tarkistus koodista | Johtopäätös |
|---|---|---|
| Nykyisen auton arvo ei siirry vaihtohyvitykseksi | Pitää paikkansa: oma raha on yksi yhteinen luku, nykyinen auto lasketaan lainattomaksi | Tärkein seuraava kokonaisuus |
| Vaihtopäätöksen päästöt puuttuvat | Pitää paikkansa: valmistuspäästöt jaetaan elinkaarelle, vaihdon hetken lisäpäästöä ei lasketa | Osa vaihtolaskuria |
| Vaihteluväli kattaa vain energian | Pitää paikkansa; tuloskortissa lukee jo "Energian hintojen vaihtelulla", mutta lisätieto-osion otsikko on yleinen | Pieni tekstikorjaus + uudet skenaariot |
| Laskennalla ei ole omia testejä | Pitää paikkansa: savutestit tarkistavat käyttöliittymän, eivät laskettuja euroja | Tehdään ensimmäisenä, koska seuraavat muutokset koskevat laskentaa |
| Mallikohtaiset kaupunki/maantie-kertoimet | Vaikeaa: VCA:n mallinimet eivät vastaa Suomen rekisterin nimiä | Myöhemmin, jos nimet saadaan yhdistettyä luotettavasti |
| Talvi kustannuksiin | EEA:n mitattu kulutus sisältää eurooppalaisen keskitalven, ei Suomen talvea; sähköautoille kerroin 1,20 on oletus | Tarvitsee lähteen (NAF/Traficom/VTT) ennen toteutusta |
| Palautekanava ja hakukonenäkyvyys | Palautekanava on suunniteltu (CLAUDE.md), hakukoneille sivulla on vain otsikko ja kuvaus | Tehdään ennen käyttäjätestausta |

Omat lisähavainnot:
- **Lähteettömät luvut**: renkaat ja muut (200–250 €/v), arvonaleneman ajomääräkorjaus 0,2 % / 1 000 km, huollon perustaso,
  sähkön toimitusketjun 16 g/kWh (tarkistettu vain toissijaisesta lähteestä). Ne on merkitty sivulle, mutta lähde puuttuu.
- **Kevythybridit** ovat samassa luokassa kuin täyshybridit (H), vaikka käyttäytyvät kuin bensiiniautot.
- **Akun koko** tiedetään vain, kun se on mallin nimessä; useimmille sähköautoille akun koko ei vaikuta toimintasäteeseen. (Korjattu 19.11.2026: arvio WLTP-toimintasäteestä × kulutuksesta.)
- **Yksi iso tiedosto**: `tools/template.html` on lähes 1 900 riviä. Toimii, mutta laskennan testaaminen erikseen
  helpottuu, jos laskentafunktiot ovat selvästi erillään käyttöliittymästä.
- **Aineistojen päivitys** on osin käsityötä (EEA, Verohallinto, VCA, Taloustaito). Tarvitaan vuosikalenteri.

## Vaihe 1 – Perusta kuntoon

### 1.1 Laskennan testisarja · koko S–M · ✅ tehty 18.11.2026 (versio 0.65)
- Tiedosto `tests/calc_cases.json` + tarkistus `smoke_checks.js`:iin: 5–8 käsin laskettua esimerkkiä
  (käteisosto, osittain laina, laina pidempi kuin omistus, sähköauto, lataushybridi, vanha NEDC-auto, nykyinen auto, osakasko).
- Jokaiselle odotetut arvot: arvonalenema, jäännösarvo, rahoitus, energia, vero, huolto, vakuutus, yhteensä, päästöt.
  Laskelma kirjoitetaan auki (kaava ja luvut), jotta sen voi tarkistaa ilman koodia.
- Valmis, kun GitHubin testiajo kaatuu, jos jokin laskettu luku muuttuu tahattomasti.

### 1.2 Pienet rehellisyyskorjaukset · koko S · ✅ tehty 18.11.2026 (versio 0.66; kevythybridit ja noin 180 mallia saivat oman WLTP-vaiheista lasketun kaupunkikertoimen)
- "Lisätietoja vaihteluväleistä" → "Energian hinnan vaihtelu" (otsikko kertoo, mitä väli kattaa).
- Kevythybridit omaksi luokakseen tai vähintään oikea kaupunkikerroin (1,13) mallinimen perusteella, jos se on tunnistettavissa.

## Vaihe 2 – Autonvaihtolaskuri (tärkein uusi kokonaisuus)

Tavoite: vastata kysymykseen "kannattaako nykyinen auto pitää vai vaihtaa, rahassa ja päästöissä".

### 2.1 Raha · koko M · ✅ tehty 18.11.2026 (versio 0.67)
- Nykyiselle autolle kentät: **jäljellä oleva laina** ja (valinnaisesti) **odotettavissa olevat korjaukset**.
- Vaihtoehtoautoille: nykyisen auton **myyntiarvo − jäljellä oleva laina** siirtyy automaattisesti omaksi rahaksi
  (vaihtohyvitys), ellei käyttäjä anna omaa summaa.
- Tuloskortissa: "Jos vaihdat: +X €/v" ja omistusajan yhteenlaskettu ero.

### 2.2 Päästöt kahdella tavalla · koko M · ✅ tehty 19.11.2026 (versio 0.70)
- **Elinkaarivertailu** (nykyinen): valmistus jaettuna elinkaarelle + käyttö.
- **Vaihtopäätöksen vaikutus**: pidä = vain käytön päästöt; vaihda uuteen = uuden auton valmistus nyt + käyttö;
  vaihda käytettyyn = rajaus kerrottava (käytetyn auton ostaminen ei synnytä uutta autoa, mutta vaikuttaa ketjuun).
  Laskentarajaus ja lähteet näkyviin, ja nämä kaksi tulosta erotellaan selvästi toisistaan.
- Päätettävä yhdessä: miten käytetyn auton ostoon kohdistetaan valmistuspäästöt (vaihtoehdot kirjataan sivulle).
- Omistajan valinta 19.11.2026: epäedullisempi tapa B = valmistus × omistusvuodet ÷ jäljellä oleva käyttöikä (vähintään omistusaika);
  uusi auto (ikä < 1 v) koko valmistus, nykyinen auto 0. Vaihtoehto 0 käytetylle autolle kerrotaan sivulla. Testitapaus 13.

## Vaihe 3 – Epävarmuus

### 3.1 Arvonalenema- ja korjausskenaariot · koko M · osittain tehty 18.11.2026 (versio 0.69)
- ✅ Jälleenmyyntiarvon vaihteluväli: Verohallinnon 65 803 päätöksestä yksittäisen auton arvo on puolella autoista ±7 % mallin tyypillisestä (`tools/resale_spread.py`).
- ⏳ Iso korjaus: avointa lähdettä korjausten hinnoille ja todennäköisyyksille ei löytynyt; ei toteuteta ilman lähdettä.
- Kaksi lisäskenaariota energian hinnan rinnalle: **jälleenmyynti ±X %** ja **yksi iso korjaus** (esim. vaihdelaatikko,
  akku). X ja korjaussummat vain lähteistetyistä luvuista (Verohallinnon verotusarvojen hajonta saman mallin ja iän sisällä
  on hyvä ehdokas; korjauksille Traficomin katsastusdata ei riitä, tarvitaan muu lähde).
- Näytetään kääntöpisteinä: "järjestys vaihtuu, jos Golfin jälleenmyyntiarvo on 18 % pienempi".

### 3.1.1 Historia vastaan tulevaisuus · koko M · ✅ tehty 19.12.2026 (versio 1.33; käyttäjäpalaute 18.12.2026, Outlander PHEV)
- Kysymys: olenko maksanut vanhalla autolla 6 vuodessa enemmän kuin mitä uusi maksaisi seuraavat 6 vuotta? Onnistuu nyt käsin: vanha auto
  ostohetken tiedoilla, oma arvonalenema-%, sama omistusaika. Puuttuu: ostovuosi, jolloin menneiden vuosien energian hinnat (Tilastokeskus) ja
  verot otettaisiin todellisina, ja "toteutunut" arvonalenema kahdesta hinnasta ilman prosenttilaskua.
- Toteutus: oma suljettava osio tulosten alla; hinnat ja kuluttajahintaindeksi vuodesta 2009 (data/prices.json history). Avoinna: silloiset ajoneuvoverot.
- Samasta palautteesta: vanhempi lataushybridi käynnistää talvella moottorin lämmitystä varten (sähköajon osuus talvella, ks. 3.2).

## Vaihe 4 – Käyttäjät mukaan

### 4.1 Palautekanava · koko M · ✅ tehty 19.11.2026 (versio 0.73): peukku + vapaaehtoinen teksti → Cloudflare Worker → yksityinen GitHub-repositorio CarFootprint-palaute
- Suunnitelma valmiina CLAUDE.md:ssä: 👍/👎 + vapaaehtoinen teksti, vastaanotin esim. Cloudflare Workers, ei seurantaa.

### 4.3 Hakukonenäkyvyys · koko S · ✅ tehty 18.11.2026 (versio 0.68): canonical, schema.org-kuvaus, noscript-teksti, sitemap.xml. Omistaja voi halutessaan lisätä sivun Google Search Consoleen (vaatii Google-tunnuksen).
- Staattinen lyhyt selitys ja laskentaperiaatteet HTML:ään (ei vain JavaScriptillä), `noscript`-teksti,
  jäsennelty data (WebApplication), englanninkielinen kuvaus.

### 4.4 Ulkoasukatselmus (palaute: "monelle liian monimutkainen") · koko M · ✅ tehty 19.11.2026 (versio 0.75)
Katselmus 19.11.2026, verrattu Erkan poista-ai-slop-taitoon. Fontit omalta palvelimelta tehty (versio 0.71). Jäljellä:
- Tuloskortti tiiviimmäksi (nyt 11 riviä): vaihteluvälit yhdeksi riviksi, energian hinta lisätietoihin.
- Ohjetekstit lyhyiksi: yksi lause näkyviin, loput lähteineen "Lisätietoja"-avauksen taakse.
- Otsikot tavallisin kirjaimin, vähemmän pyöreitä "pillereitä", kuvaavat otsikot toistuvien "Lisätietoja"-otsikoiden tilalle.
- Merkit ✎ ☆ × yksinkertaisiksi kuvakkeiksi; otsikon "Esimerkkiautot ovat esimerkkejä" pois.
- Tasalevyinen fontti vain tuloslukuihin ja taulukkoon; osa kehyksistä pois.
- Periaate (omistaja 19.11.2026): tieto ja lähdeviitteet pysyvät sivulla tekstinä, vain piilotettuina avattavien kohtien taakse.
- Muutokset tarkistetaan ennen ja jälkeen -kuvina puhelimella ennen pushausta.

### 4.5 Käytetäänkö laskuria? Käyttömäärän seuranta ilman seurantaa · koko S–M · ✅ sivu tehty 17.12.2026 (versio 1.14: nimetön käyttötapahtumien laskenta); käytössä Cloudflaressa 18.12.2026 alkaen, tilastosivulla myös palautteiden määrät
- Tarve: omistaja haluaisi tietää, käyttääkö laskuria kukaan, mutta sivun lupaus on "ei seurantaa" eikä sivu lataa mitään
  muilta palvelimilta (smoke check 13). Nyt käytöstä kertovat vain palautteet ja automaattiset virheilmoitukset.
- Vaihtoehdot (yksityisyyttä parhaiten suojaavasta alkaen):
  1. **Google Search Console** – ei muutoksia sivuun (DNS-tietue Nordwebissä): näkyvyys ja klikkaukset Googlen hauissa ja
     hakusanat. Ei kerro muualta (esim. Facebookista) tulevista.
  2. **Nimetön käyntilaskuri omassa palautepalvelussa** (Cloudflare Worker + Workers KV): sivu lähettää latautuessaan yhden
     kutsun (esim. kieli), palvelu tallentaa vain päiväkohtaisen määrän; ei IP-osoitteita, evästeitä eikä laitetietoja.
     Omistaja liittää päivitetyn workerin Cloudflareen. Sivun "ei seurantaa" -tekstiä tarkennetaan ("vain nimetön käyntimäärä"),
     ja laskuri kerrotaan perusteluissa.
  3. Valmis palvelu (GoatCounter, Cloudflare Web Analytics): lataa koodia muualta → ristiriidassa periaatteen kanssa, ei suositella.
- **Omistajan kiinnostus (17.12.2026): nimenomaan laskurin käyttö, ei sivukäynnit.** Ensisijainen idea, jos anonyymisti onnistuu:
  **nimetön käyttötapahtumien laskenta.** Luonnos:
  - Lasketaan vain muutama tapahtuma, jotka kertovat että laskuria oikeasti käytetään: automalli valittu, ajomäärää muutettu,
    "Hae edullisin" avattu / auto lisätty sieltä, jakolinkki tehty, nykyinen auto merkitty. Kukin tapahtuma enintään kerran
    käyntiä kohden (sessionStorage-merkki, kuten virheilmoituksissa), joten yksi innokas käyttäjä ei paisuta lukuja.
  - Lähetetään vain tapahtuman nimi ja kieli (fi/en) omaan palautepalveluun (Cloudflare Worker, sama kuin palaute).
    Ei käyttäjätunnistetta, evästettä, laitetietoja, valittua mallia eikä lukuja (ajomäärä, hinta) – vain "tapahtui".
  - Worker kasvattaa päiväkohtaista laskuria (Workers KV tai D1: päivä + tapahtuma → määrä) eikä tallenna IP-osoitetta;
    Workers Logs pysyy pois päältä. (Cloudflare näkee verkkotasolla IP:n kuten minkä tahansa pyynnön, mutta sitä ei tallenneta.)
  - Tulokset omistajalle: esim. viikoittainen yhteenveto issueksi yksityiseen palautevarastoon tai yksinkertainen salattu
    tilastosivu workerissa (vain päiväsummat).
  - Avoimuus: perusteluihin oma kohta ("Mitä sivu laskee käytöstä"), sivun "ei seurantaa" -lupaus tarkennetaan muotoon
    "ei seurantaa – vain nimetön päiväkohtainen määrä siitä, kuinka usein laskurin toimintoja käytetään". Koodi on avointa
    (AGPL), joten kuka tahansa voi tarkistaa, mitä lähetetään. Mahdollisesti valinta "älä laske minun käyttöäni".
  - Arvio: anonyymisti toteutettavissa; koska mitään yksittäiseen ihmiseen liitettävää ei tallenneta, evästebanneria ei tarvita.
    Omistajan työ: liittää päivitetty worker Cloudflareen ja luoda KV-tila (Claude opastaa).
- Muuta: Cloudflaren Worker-pyyntömäärä palautteen ja virheilmoitusten osalta on jo olemassa, mutta ei kerro käytöstä.
- Päätettävä: mitkä tapahtumat lasketaan, miten omistaja näkee luvut ja lupauksen uusi sanamuoto.

### 4.6 "Korjattu palautteen perusteella" -lista sivulle · koko S · ✅ tehty 17.12.2026 (versio 1.17: "Mitä uutta?" sivun yläosassa, data/changelog.json)
- Tarve: palaute ja vikailmoitukset ovat nimettömiä ja menevät yksityiseen varastoon (CarFootprint-palaute), joten
  ilmoittaja ei näe vastausta eikä tiedä, johtiko ilmoitus korjaukseen. Ensimmäinen tapaus: Enyaq 60 -ilmoitus (#11,
  korjattu versiossa 1.16), johon vastaus jäi vain yksityiseen varastoon.
- Toteutus: julkinen lista sivulla, esim. versionumeron vieressä avautuva "Mitä uutta / korjattu palautteen perusteella"
  (FI/EN), uusimmat ensin: päivä, versio, lyhyt kuvaus ("Škoda Enyaq 60:n toimintamatka ja kulutus korjattu – kiitos
  ilmoittajalle"). Ei nimiä eikä ilmoitusten tekstiä sellaisenaan; vain mitä korjattiin.
- Lähde: tiedosto esim. data/changelog.json (päivä, versio, fi, en, palaute kyllä/ei), build.py injektoi sen; Claude lisää
  rivin aina, kun palautteen perusteella tehty muutos julkaistaan. Mahdollisesti myös sivun palautelomakkeen kiitosviestiin
  maininta: "Korjaukset näkyvät listassa Mitä uutta".
- Takautuvasti 17.12.2026 tehdyt palautteeseen perustuvat muutokset: Enyaq 60 (1.16), hintakentän kaatuminen tyhjänä
  (1.15, automaattiset virheilmoitukset), ajan auton loppuun + kotilaturin pois jättäminen (1.06–1.08), arvonaleneman
  porras (1.09), myyntitapa (1.11–1.12).

## Vaihe 5 – Tarkkuus (kun edelliset ovat valmiina)

- Katsastuksiin perustuva käyttöikä `life`-oletukseksi (avoin idea).
- ✅ Mallikohtainen kokonaismassa Traficomin rekisteristä käyttövoimaveroon (19.12.2026, versio 1.35; `tools/car_mass.py`, 349/350 riviä).
- Suomalainen tai eurooppalainen lähde huollon kasvukertoimille (nyt Consumer Reports, USA).
- ✅ Renkaat vannekoon mukaan lähteistetyin hinnoin ja kestoin, muut kulut ADAC:n mukaan, huolto ja renkaat tarkistettu
  Tilastokeskuksen kulutustutkimusta vasten (19.11.2026, versio 0.77). Lähde puuttuu yhä arvonaleneman ajomääräkorjaukselle.
- Mallikohtaiset kaupunki/maantie-kertoimet, jos VCA:n ja rekisterin mallinimet saadaan yhdistettyä.
- ✅ Akun koko useammalle sähköautomallille (19.11.2026, versio 0.74): arvio EEA:n WLTP-toimintasäde × kulutus, 119/123 sähköautoriviä.
- €/km → lisäkilometrin hinta, kun huollon ja arvonaleneman kilometririippuvuudelle on lähteet.

### 5.5 Mallien vuodet ja ajomäärät käyttöönottopäivästä · koko M · ✅ tehty 20.12.2026 (versio 1.44)
- **Ongelma:** luettelo laski auton iän ensimmäisestä rekisteröinnistä Suomessa, joten käytettynä tuotu auto näytti todellista nuoremmalta. Autoista 18 % on
  otettu käyttöön vähintään 2 vuotta ennen Suomen rekisteröintiä.
- **Toinen virhe löytyi samalla:** rekisterin mittarilukema on viimeisimmästä katsastuksesta (4, 6, 8 ja 10 vuoden iässä, sitten vuosittain) tai tuontihetkeltä, mutta
  se jaettiin auton nykyisellä iällä. Alle 4-vuotiailla kotimaisilla autoilla lukema on vain 3–5 %:lla, ja ne ajavat noin 45 000 km/v (todennäköisesti takseja).
- **Ratkaisu:** vuosimalli = käyttöönottovuosi; ajomäärä = lukema / ikä lukeman aikaan; alle 30 lukemaa → käyttövoiman mediaani; viimeinen vuosimalli =
  viimeinen vuosi, jolta on vähintään 1 % mallin autoista. Tarkistus: ajomäärä on tasainen (14 300–16 700 km/v) kaikissa ikäluokissa, ja säännöstä tulevat samat
  viimeiset vuosimallit kuin käsin kirjatut (Auris 2019, e-Golf 2020).
- **Vaikutus:** mediaanit bensiini 12 600 (ennen 11 800), diesel 20 800, kaikki 15 300 (14 500) km/v; BMW 320D 25 700 → 20 800. Vuosikulu muuttui 90 %:lla
  tuloksista −0,7…+1,5 %.

### 5.6 (osa) Dieselhybridit dieselillä · koko S · ✅ tehty 20.12.2026 (versio 1.45)
- **Ongelma:** hybridin polttoainetta ei luettu rekisteristä, joten kaikki hybridit laskettiin bensiinillä. Virhe koski 15 riviä: 8 tavallista (BMW 320d ja 520d xDrive,
  Audi A6, Mercedes E 220 d, Volvo V60 Cross Country, V90 ja V90 Cross Country) ja 7 ladattavaa (Mercedes C, E, GLC ja GLE "de", Volvo V60 Plug-in ja Twin Engine 2013–2018).
  Väärin olivat polttoaineen hinta, litrat CO₂-päästöstä, mitattu kulutus (bensiinimallien kertoimet), päästökerroin ja käyttövoimavero.
- **Ratkaisu:** rekisterin polttoainekoodi ratkaisee, ja rivillä on vain yhden polttoaineen autoja. Käyttövoimavero on 5,5 snt (tavallinen dieselhybridi, kuten diesel) tai
  3,6 snt (ladattava; ajoneuvoverolaki 11 §, muutos 814/2024). Huollon lähtötaso on sama kuin dieselillä. Uutena rivinä Mercedes E 300 BlueTEC Hybrid 2012–2015.
- **Vaikutus:** todellinen kulutus pieneni tavallisilla dieselhybrideillä 5–26 %, mutta vuosikulu nousi (mediaani 8 %), koska käyttövoimavero puuttui kokonaan (460–520 €/v) tai
  oli ladattavilla liian pieni (90–110 €/v, oikein 330–430 €/v). Bensiinihybridien hinta-arviot muuttuivat enintään noin 4 %, koska dieselhybridien hinnat eivät enää sekoitu niihin.

### 5.6 (osa) Samannimisten hybridien molemmat polttoaineet · koko S · ✅ tehty 21.12.2026 (versio 1.46)
- **Ongelma:** kun samannimisessä hybridissä on sekä bensiini- että dieselautoja, luettelossa oli vain yleisempi polttoaine.
- **Ratkaisu:** harvinaisempi polttoaine saa oman rivin luettelon loppuun, kun autoja on vähintään 30. Uusia rivejä on 8: bensiinikäyttöiset Volvo V60 Cross Country
  (228 autoa) ja V90 (49) sekä dieselkäyttöiset Volvo V60 (178), Audi A4 Avant (99) ja Limousine (44), Kia Ceed (90) ja Sportage (50) sekä Hyundai Tucson (57).
- **Vaikutus:** muiden 796 rivin luvut, jakolinkit ja tallennukset pysyivät ennallaan.

### 5.6 (osa) Hybridien karkeat hinnat ja vanhat jakolinkit · koko S · ✅ tehty 21.12.2026 (versio 1.47)
- **Hinnat:** 30 hybridimallilla ei ollut omaa hinta-arviota, joten arvo uutena oli kaikkien hybridien mediaani 43 400 €, myös Suzuki Swiftillä ja Fiat 500:lla. Nyt käytetään
  saman mallin ladattavan version arvoa tai sen puuttuessa bensiiniversion (18 mallia). Malleilla, joiden hybridillä on oma arvio, ladattavan version arvo osui 15 %:n sisään
  13 mallilla 13:sta ja bensiiniversion 20 mallilla 27:stä. Vuosikulu laski 16 mallilla (enimmillään noin 25 %) ja nousi kahdella (Volkswagen Tiguan 2 %, Volvo S60 10 %).
- **Jakolinkit:** linkin tunniste oli rivinumero ja kahden merkin tarkiste. Kun luettelo päivittyi 17.12.2026, rivit siirtyivät, ja vanhat linkit avasivat 119 mallilla
  588:sta väärän auton. Vanhat rivijärjestykset ovat nyt tiedostossa data/link_rows.json, ja kaikki 588 mallia avautuvat oikein. Uuden linkin tunniste tehdään mallin nimestä.
  Poikkeus: Volkswagen Tiguanin dieselin linkki, joka tehtiin 17.12. iltapäivällä, avaa Volvo EX30:n, koska tunnisteet ovat samat.

### 5.6 (osa) Listahinnat ja ennen vuotta 2008 loppuneet mallit · koko S–M · ✅ tehty 21.12.2026 (versio 1.48)
- **Listahinnat:** 10 hybridin arvo uutena on Suomen listahintojen keskikohta lähteineen. Seitsemästä niistä on 2–4 verotuspäätöstä, ja listahinta osuu niihin 10 %:n sisään.
  Ford Mondeo -hybridi ja Suzuki S-Cross saivat arvon verotuspäätöksistä, joissa niillä on toinen nimi. Vuosikulu laski 11 mallilla (enimmillään 15 %) ja nousi yhdellä (Nissan X-Trail 6 %).
- **Bensiiniautot ilman omaa arviota** (72 mallia) saavat saman merkin bensiinimallien mediaanin: tyypillinen virhe 28 %, kaikkien merkkien mediaanilla 37 %.
- **Vanhat mallit** (käyttäjäpalaute: Nissan Almeraa ei löydy): 69 mallia ja 68 600 autoa, vuodesta 2001 alkaen ensirekisteröidyt autot, joilla on NEDC-arvo.

### 5.6 (osa) Moottorin valinta · koko M · ✅ tehty 22.12.2026 (versio 1.51, käyttäjäpalaute)
- **Ongelma:** saman mallin kaikki moottorit ovat luettelossa samalla rivillä, joten kulutus on niiden mediaani. Almeran 1,8-litraisen arvio oli noin litran liian pieni.
  Ennen WLTP-aikaa hyväksytyissä autoissa rivin luku poikkeaa auton omasta virallisesta luvusta keskimäärin 3,9 %, moottorikoon mukaan laskettuna 2,3 %.
- **Ratkaisu:** vapaaehtoinen valikko auton kortille 392 malliin, joissa moottori muuttaa kulutusta yli 5 % jonain vuonna. Luvut ovat Traficomin rekisteristä vuosimalleittain. Samankokoiset
  moottorit erotellaan tehon mukaan vain, jos niiden kulutus eroaa yli 5 %.
- **Rajoitus:** ero todelliseen ajoon on mallin keskiarvo, koska moottorikohtaista mittausta ei ole. Hinta, huolto ja vakuutus eivät muutu.
- **Vaikutus:** ilman valintaa kaikkien 874 mallin tulokset ovat samat kuin versiossa 1.50, ja vanhat linkit avautuvat ennallaan.

### Lataushybridin omat kulutukset ja esimerkit oman auton mukaan · koko M · ✅ tehty 26.12.2026 (versio 1.52, käyttäjäpalaute)
- **Ongelma 1:** ladattavan hybridin omaa keskikulutusta ei voinut kirjoittaa Kuluerittelyyn, ja kortin kentät tarkoittivat kulutusta pelkällä polttoaineella ja pelkällä sähköllä.
  Auton näytön luvuilla (3,0 l ja 9 kWh/100 km) energia maksoi laskurissa 806 €/v, vaikka oikea summa on noin 1 250 €. Oletus oli 2 178 €, koska sähköajoa oletettiin vain 25 %.
- **Ratkaisu 1:** kentät auton näytön keskikulutuksille, sähköajon liukusäädin Kuluerittelyyn ja auton kortille sekä kaikkien lataushybridien oletukseksi 38 % (Suomessa mitattu osuus,
  Traficom 5.1.2026), jotta samaa kuljettajaa verrataan samalla osuudella. Myös oman sähköauton kulutuksen voi kirjoittaa Kuluerittelyyn.
- **Ongelma 2:** esimerkkiautot valittiin aina enimmäishinnan (12 000 €) mukaan, joten vuoden 2021 Outlanderia verrattiin vuoden 2018 Golfiin ja vuoden 2021 Leafiin.
- **Ratkaisu 2:** kun oma auto on valittu, esimerkit ovat samanikäisiä sekä samaa hinta- ja kokoluokkaa. Enimmäishinnan mukaan voi yhä valita, ja yli 15-vuotiailla autoilla se on ainoa tapa.
- **Vaikutus:** lataushybridien vuosikulu pienenee, koska oletus muuttui. Muiden mallien tulokset ja alkunäkymän esimerkit ovat samat kuin versiossa 1.51, ja vanhat linkit avautuvat ennallaan.

### Vanhan, halvan auton omistajat · koko M · ✅ tehty 21.12.2026 (versio 1.50, käyttäjäpalaute)
- **Ongelma:** 25 vuotta vanha Corolla näytti 15 000 kilometrillä kalliimmalta (5 423 €/v) kuin vuoden 2021 Leaf (4 879 €/v), koska oletuksina olivat täyskasko ja korjaamohuolto. Omistajan
  omilla luvuilla auto maksaa selvästi vähemmän. Epäedullinen oletus on perusteltu ostettavalle autolle, mutta nykyisessä autossa se saa vaihtamisen näyttämään liian kannattavalta.
- **Oletukset:** kasko auton arvon mukaan (alle 3 000 € vain liikennevakuutus, 3 000–10 000 € osakasko, sitä kalliimpi täyskasko; omistajan päätös) ja nykyisen auton huolto 42–100 % perustasosta
  arvon mukaan. Kuluerittelyssä voi valita Huollan itse. Sama Corolla maksaa nyt 4 249 €/v eli vähemmän kuin Leaf.
- **Budjetti ja laina:** esimerkkiautot mahtuvat hintahaarukkaan (5 000 eurolla Prius ja Leaf), ja Ilman lainaa tarkoittaa, ettei lainaa lasketa.
- **Koko:** auton pituus rekisteristä kortille ja hakuun. Korimalli jäi pois, koska valmistajat merkitsevät sen rekisteriin eri tavoin.
- **Vaikutus:** täyskaskolla laskettuna kaikkien mallien tulokset ovat samat kuin versiossa 1.49. Vanhat jakolinkit näyttävät entiset luvut.

## Vaihe 6 – Uudet kysymykset

### 6.1 "Hae edullisin minun ajollani" · koko M–L · ✅ tehty 20.11.2026 (versio 0.86; suodatin käyttövoiman mukaan, ei vielä korimallia)
Laskuri etsii koko malliluettelosta (588 mallia) ne autot, jotka ovat käyttäjän ajomäärällä ja enimmäishinnalla
halvimpia vuodessa, ja näyttää esim. viisi parasta (malli, vuosimalli, €/v, CO₂). Valmiina on jo melkein kaikki:
mallin valinta täyttää hinnan, iän ja mittarilukeman (MV0, autoPriceAge), ja calc() laskee vuosikulun.
- Toteutus: käy läpi rivit, joilla on hinta-arvio (noin 80 %), sovita nuorin vuosimalli budjettiin, laske calc() ja
  järjestä. Puhelimella nopea (588 × calc on kevyt).
- Rehellisyys: arvio on mallien keskiarvo, ei yksittäinen auto; näytetään jälleenmyyntiväli ja merkitään mallit,
  joilla on vähän dataa (pieni rekisterimäärä, ei mallikohtaista kulutusta). Valinta lisää auton vertailuun.
- Avoin kysymys omistajalle: suodattimet (käyttövoima, koko/korimalli, vain yleiset mallit) – korimallia ei vielä ole datassa.

Kohdat 6.2 ja 6.2.1 (ilman omaa autoa): [selvitykset.md](selvitykset.md#ilman-omaa-autoa-62-ja-621).

### 6.4 Haku vähimmäistoimintasäteen mukaan · koko S–M · ✅ tehty 18.12.2026 (versio 1.22; sähköautot, oletus kova pakkanen; ennen 2020 tehtyjen luvut yhä auki)

"Hae edullisin" saa sähköautoille rajan "Toimintasäde vähintään … km". Data on jo sivulla (EVY: WLTP-toimintasäde
rekisteröintivuosittain, 1.21), joten uutta aineistoa ei tarvita vuosien 2020–2026 autoille.

- **Kattavuus:** 130 sähköautoriviä, joista haussa (hinta-arvio ja vähintään 200 autoa) 115; niistä toimintasäde puuttuu
  kahdelta (BMW iX3 50, MG Marvel R).
- **Mikä toimintasäde?** Kokeilu oletusajolla, enimmäishinta 25 000 €, montako mallisarjaa täyttää rajan:
  | Raja | WLTP uutena | Nyt (akun kunto arvioitu) | Kova pakkanen (−38 %) |
  |---|---|---|---|
  | 200 km | 27 | 27 | 25 |
  | 300 km | 27 | 26 | 4 |
  | 400 km | 17 | 10 | 0 |
  Ehdotus: valinta "Nyt, kesällä" / "Kovassa pakkasessa"; oletus pakkanen (pessimistinen, vastaa kysymykseen "pääsenkö
  perille talvella"). Luvut samat kuin auton kortissa (sohOf, NAF_WINTER).
- **Este: ennen vuotta 2020 rekisteröidyt.** EEA-aineisto alkaa 2020, ja vanhempi auto saa vanhimman vuoden luvun:
  vuoden 2012 Nissan Leafille näkyy 270 km, vaikka se on 24 kWh:n auto, jonka EPA-toimintasäde oli 73–84 mailia
  (117–135 km; luvut tarkistettava lähteestä). Sama Leaf on nyt haun edullisin tulos. Koskee 19 sähköautoriviä, mutta vain
  4 403 sähköautoa 209 703:sta (2 %, Traficom 30.9.2026).
  → Toimintasäderajan kanssa hakuun otetaan vain vuosimallit, joilta on oma luku, tai joiden akku näkyy mallin nimessä
  (Leaf 40 kWh); ohitettujen määrä kerrotaan. → Lisäksi kortilla ei pidä näyttää uudemman auton lukua vanhalle.
- **Lähteitä vanhoille:** EEA:n vuodet 2018–2019 (katselin katkolla 18.12., kentän saatavuus tarkistamatta);
  Yhdysvaltain EPA:n fueleconomy.gov-tietokanta (toimintasäde vuosimalleittain 2011 alkaen, vehicles.csv; palvelin antoi
  18.12. virheen 503): Leaf, Model S/X, i3, e-Golf, Ioniq, Kona, Soul; ei Zoea. EPA-luku on WLTP:tä pienempi, joten se
  merkitään erikseen. Traficomin rekisterissä ei ole toimintasädettä eikä akun kokoa.
- **Lataushybridit:** oma raja sähköllä ajettavalle matkalle (esim. työmatka 50 km) on mahdollinen samalla tavalla; ensin
  sähköautot. Kun raja on käytössä, muut käyttövoimat jätetään haussa rauhaan (niillä ei ole toimintasädeongelmaa).
- **Toteutus:** globaali `minRange` (tyhjä = ei rajaa, GIDS:n loppuun) ja `rangeMode`; ehto findCheapest()-silmukkaan
  vuosimalleittain; LIM_OPT-raja; toimintasäde näkyviin tulosriville; teksti m-find; savutesti: kaikki tulokset täyttävät rajan.

## Vaihe 7 – Ideoita bilbil.fi:n laskurista (omistaja 20.11.2026)

Vertailukohta: https://bilbil.fi/laskurit/auton-kustannukset (Actus Analytics Group Oy, käytettyjen autojen kauppapaikka).
Heillä rekisterikilpihaku, vakuutusarvio bonuksen ja iän mukaan, kilometrikorvausvertailu, pikalataus erikseen,
kuukausi/vuosi/km-välilehdet ja renkaanvaihdot 70 €/v. Arvonalenema, huolto ja renkaat ovat heidän omia oletuksiaan
ilman avointa tilastoa (heidän oma maininta). Rekisterikilpihakua ei tehdä: Traficomin avoimessa datassa ei ole kilpiä,
ja maksullinen rajapinta toisi kustannuksia ja yksityisyyskysymyksiä.

### 7.1 Kilometrikorvausvertailu · koko S · ✅ tehty 17.12.2026 (versio 1.05; 58 snt/km vuonna 2027, VH/5639/00.01.00/2026)
Kattaako verovapaa kilometrikorvaus auton kulut per km (ja kuinka paljon jää yli tai puuttuu), kun osa ajosta on työajoa.
- Lähde: Verohallinnon päätös verovapaista matkakustannusten korvauksista vuonna 2026, VH/6575/00.01.00/2025, 7.11.2025:
  oma auto 55 senttiä/km (korotukset: perävaunu +9, matkustaja +4 jne.; ei porrastusta 5 000 km:n jälkeen, se on
  työehtosopimusten asia). https://www.vero.fi/syventavat-vero-ohjeet/paatokset/47405/
- Vuoden 2027 päätös on julkaistu (sivulla linkki uudempaan); tarkista summa ennen toteutusta (blogin mukaan 58 snt, ei varmistettu).
- Toteutus: kenttä "työajoa km/v", tuloskorttiin korvaus vs. lisäkilometrin hinta. Huom: rehellisin vertailu on
  lisäkilometrin hinta (energia + huollon kasvu + arvon lasku km:n mukaan), ei keskimääräinen €/km – liittyy avoimeen
  ideaan "€/km → lisäkilometrin hinta".

### 7.2 Pikalatauksen osuus · koko S · ✅ tehty 19.12.2026 (versio 1.35: julkinen lataus 22 % ja 0,32 €/kWh, Traficomin markkinakatsaus 2025; alla vanhat muistiinpanot)
Sähköautoille ja lataushybrideille kotilatauksen lisäksi pikalatauksen osuus (%) ja hinta.
- Hinta: Eleport, Fast-charging price report lokakuu 2026 (julk. 27.10.2026): Suomen mediaani 0,35 €/kWh, 11 operaattoria
  (Tesla, Lidl, ABC, Plugit, K-Lataus, Neste, Faast, St1, Autoliitto, Recharge, IONITY), satunnaislataajan hinnat,
  vaihteluväli 0,21–0,47 €/kWh; Euroopan mediaani 0,55. https://eleport.com/?p=21160 (raportit neljännesvuosittain,
  myös Q1 2026). Hinnat ilman aloitusmaksuja; pessimistinen valinta voisi olla vaihteluvälin yläpää tai mediaani + aloitusmaksut.
- Osuus: lähde puuttuu. Traficom 17.12.2025: julkisesta latauksesta maksettiin 2024 yli 50 milj. €, tieliikenteen
  sähkönkulutus 777 GWh (https://traficom.fi/en/news/electric-vehicle-drivers-paid-more-eur-50-million-charging-2024);
  julkisen latauksen kWh-määrää ei kerrota. Jos löytyy julkisen latauksen GWh, osuuden voi laskea. Muuten oletus, merkitty.
- Pikalatauksessa ei lisätä kotilatauksen häviötä samalla tavalla (häviö maksetaan jo kWh-hinnassa? tarkista).

### 7.3 Kuukausi-, vuosi- ja km-näkymä · koko S · ✅ tehty 17.12.2026 (versio 1.05)
Tuloskorttien ja kulutaulukon yksikön vaihto välilehdillä (€/kk, €/v, €/km). Kuukausiluvut ovat jo korteissa.

### 7.4 Renkaanvaihdot ja rengashotelli · koko S · ✅ tehty 19.12.2026 (versio 1.35: valinta Lisäasetuksissa, Vianor 42 € / vaihto ja 37 € / kausi "alkaen"; oletus 0 €)
- Kuluttajaliiton hintakysely 19.3.2020 (Moottori): renkaanvaihto 20–45 € kerta (16″, kesärenkaat ilman vanteita,
  44 vastausta 13 kunnasta) → kaksi vaihtoa vuodessa 40–90 €. https://moottori.fi/uutinen/ala-maksa-liikaa-renkaanvaihdossa-hurjat-hintaerot/
- Rengashotelli: ei luotettavaa hintaa (vanhoja 30–120 €). Etsittävä tuoreempi kysely tai ketjujen hinnastot.
- Toteutus: osaksi Muut kulut -erittelyä (nyt ADAC:n pesu ja hoito 250 €), oma rivi "renkaanvaihdot", Jätä pois -nappi.

## Vaihe 8 – Ideoita Autokalkulaattorista

### 8.1 Kulut ja päästöt omistusajan mukaan · koko M · ✅ tehty 17.12.2026 (versiot 1.01 ja 1.03: vuosikulu, kertyneet päästöt, näkymävalinta)
- Kuvaaja: keskimääräinen vuosikulu omistusvuosien mukaan (1–15 v) jokaiselle autolle, oma omistusaika merkittynä ja
  vuodet, joissa järjestys vaihtuu. Vastaa kysymykseen "kuinka kauan auto kannattaa pitää" ja tukee autonvaihtolaskuria.
- Myöhemmin samaan: kertyneet päästöt vuosittain (valmistus heti alussa, ajo vuosittain).

### 8.4 Jokaiselle autolle oma omistusaika ("ajan loppuun") · koko L · ✅ tehty 18.12.2026 (versio 1.26)
- Lähtökohta (käyttäjäpalaute 17.12.2026): auto ajetaan loppuun ja romutetaan. Versio 1.07 toi valinnan "Ajan auton loppuun"
  (jäännösarvo 0) ja 1.08 sen alle jokaisen auton arvioidun jäljellä olevan käyttöiän (katsastustiedot) napeiksi, mutta
  omistusaika on yhä yhteinen. Jos autojen jäljellä olevat käyttöiät eroavat paljon (esim. 12 v vanha vs uusi), yhteinen
  aika on jollekin liian lyhyt (näyttää kalliimmalta) tai liian pitkä.
- Toteutus: Ajan loppuun -tilassa jokaisella autolla oma omistusaika (oletus = arvioitu jäljellä oleva käyttöikä, muokattava
  kortilla), vertailu vuosikuluna. Vaikuttaa lainalaskentaan, omistusajan kuvaajaan, kääntöpisteisiin, kokonaissummaan
  (eri pituiset jaksot: näytä vain vuosikulu tai kerro jaksot), jakolinkkeihin (uusi SHARE_F-kirjain) ja testitapauksiin.
- Avoin: jäljellä olevan käyttöiän arvio ehdollisena jo saavutettuun ikään (nyt mediaani miinus ikä, varovainen).

### 8.5 Yksityisleasing · koko M · ✅ tehty 18.12.2026 (versio 1.27; omistajan toive)
- Auton kortilla valinta "Yksityisleasing oston sijaan": kuukausierä omasta tarjouksesta, ensimmäinen erä, sopimusaika, ajomäärä,
  ylikilometrit ja erään sisältyvät kulut (huolto, renkaat, vakuutukset, vero). Oletusehdot: K-Auton esimerkkisopimukset
  (k-auto.fi/leasing/yksityisleasing, luettu 18.12.2026; tarjoukset voimassa 31.12.2026 asti → tarkista ehdot vuodenvaihteen jälkeen).
- ✅ Vaihtoehdot (1.28): K-Auto, Volvo, Toyota, Ayvens, Auto Bassadone, Autoleasing.fi, K-Auto käytetyt ja Hertz MiniLeasing.
  Audin sivu ei auennut (403). Puuttuu vielä: Kia, Hyundai, BMW, Mercedes, Tesla, OP, Secto ja muut, joiden ehtoja ei löytynyt haulla.
- Myöhemmin: ajamattomien kilometrien hyvitys, palautusvauriot ja ennenaikainen päättäminen (lähde puuttuu); leasing "Hae edullisin"
  -hakuun vain, jos löytyy avoin tarjousdata; yritysleasing yrittäjäosan mukana (vaihe 12).

## Vaihe 12 – Yritysosio (omistaja 18.12.2026: avoimesti, lisenssi pysyy AGPL:nä)

### 12.1 Toiminimi · koko M · ✅ tehty 18.12.2026 (versio 1.29)
- Omistus: yksityinen / toiminimi, oma marginaalivero ja yritystoiminnan ajot. Lähteet: Verohallinnon ohje VH/721/00.01.00/2025 (matkakustannukset),
  päätös 58 snt/km vuodelle 2027, yrittäjävähennys 5,5 % (2027).
- Puuttuu: todellisten kulujen vertailu, kun työajoa on enintään puolet (ohjeen 5.5.4); poistojen ajoitus (25 %); alv yksinomaisessa käytössä.

### 12.2 Osakeyhtiö ja autoetu · koko L · ✅ tehty 18.12.2026 (versio 1.30)
- Yhtiön auto + vapaa autoetu vs. oma auto + veroton kilometrikorvaus, omistajan kannalta verojen jälkeen; edullisempi näytetään.
- Lähteet: luontoisetupäätös 1037/2026 (2027), yhteisövero 18 % (2027), osinko 7,5 %, työnantajan sairausvakuutusmaksu 1,87 % (VNA 1044/2026).
- ✅ Palkansaajan työsuhdeauto (vapaa autoetu ja käyttöetu) auton kortilla (versio 1.31).
- Puuttuu: yrittäjän käyttöetu, yritysleasing alv 0 %, poistojen ajoitus, hinnat uutena maahantuojien listoilta (nyt arvio mallin arvosta).

## Alkuperäinen järjestys 18.11.2026

1. Laskennan testisarja (1.1) ja pienet korjaukset (1.2).
2. Autonvaihtolaskuri, raha (2.1).
3. Autonvaihtolaskuri, päästöt (2.2) – vaatii omistajan päätöksen rajauksesta.
4. Palautekanava (4.1) ja hakukonenäkyvyys (4.3).
5. Epävarmuusskenaariot (3.1).
6. Käyttäjätestaus (4.2) – tulokset ohjaavat vaiheita 3.2 ja 5.
