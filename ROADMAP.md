# AutonKulut.fi – kehityssuunnitelma

Laadittu 18.11.2026 (versio 0.63). Pohjana ulkoinen arvio (ChatGPT, 18.11.2026) ja Clauden oma arvio koodista.
Suunnitelma elää: merkitse tehdyt kohdat ja päivitä järjestystä tarpeen mukaan.

## Lähtökohta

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

## Vaihe 1 – Perusta kuntoon (seuraavaksi)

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

### 3.2 Talvi kustannuksiin · koko S–M, vaatii lähteen
- Kuukausittainen sähkönkulutuksen kerroin Suomen lämpötiloille (lähde-ehdokkaat: NAF, VTT, Traficom/Motiva).
  Toteutetaan vain, jos lähde antaa vuositason vaikutuksen.
- Haku 19.12.2026: mitattua koko vuoden kulutusta Suomesta tai Pohjoismaista ei löytynyt. Lähin on norjalainen tutkimus (Battery Electric Vehicle
  Fast Charging – Evidence from the Norwegian Market, 2020): talvella noin 25 % yli WLTP:n, mutta luku on käyttäjien arvio, ei mittaus. Laskurin
  kerroin 1,20 kattaa jo osan talvesta, joten talvilisä voisi laskea saman asian kahdesti. Ei toteuteta vielä.

## Vaihe 4 – Käyttäjät mukaan

### 4.1 Palautekanava · koko M · ✅ tehty 19.11.2026 (versio 0.73): peukku + vapaaehtoinen teksti → Cloudflare Worker → yksityinen GitHub-repositorio CarFootprint-palaute
- Suunnitelma valmiina CLAUDE.md:ssä: 👍/👎 + vapaaehtoinen teksti, vastaanotin esim. Cloudflare Workers, ei seurantaa.

### 4.2 Käyttäjätestaus, kevyt malli · omistajan työ · ohje docs/kayttajatestit.md (pikatesti tekemättä)
- Omistaja valitsi kevyen mallin 18.12.2026: 2–3 tuttua, 5 minuuttia, yksi tehtävä ("paljonko oma autosi maksaa vuodessa").
- Jatkuva seuranta: palaute, Facebook-kommentit ja käyttötilasto (ajomäärä muutettu ja malli valittu suhteessa sivun avauksiin).
- Uusi pikatesti ison muutoksen jälkeen tai jos tilasto huononee. Kun ensimmäinen on tehty, lisää otsikkoon "✅ tehty" (muistutus loppuu).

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

## Vaihe 6 – Uudet kysymykset (omistajan toiveet 20.11.2026)

### 6.1 "Hae edullisin minun ajollani" · koko M–L · ✅ tehty 20.11.2026 (versio 0.86; suodatin käyttövoiman mukaan, ei vielä korimallia)
Laskuri etsii koko malliluettelosta (588 mallia) ne autot, jotka ovat käyttäjän ajomäärällä ja enimmäishinnalla
halvimpia vuodessa, ja näyttää esim. viisi parasta (malli, vuosimalli, €/v, CO₂). Valmiina on jo melkein kaikki:
mallin valinta täyttää hinnan, iän ja mittarilukeman (MV0, autoPriceAge), ja calc() laskee vuosikulun.
- Toteutus: käy läpi rivit, joilla on hinta-arvio (noin 80 %), sovita nuorin vuosimalli budjettiin, laske calc() ja
  järjestä. Puhelimella nopea (588 × calc on kevyt).
- Rehellisyys: arvio on mallien keskiarvo, ei yksittäinen auto; näytetään jälleenmyyntiväli ja merkitään mallit,
  joilla on vähän dataa (pieni rekisterimäärä, ei mallikohtaista kulutusta). Valinta lisää auton vertailuun.
- Avoin kysymys omistajalle: suodattimet (käyttövoima, koko/korimalli, vain yleiset mallit) – korimallia ei vielä ole datassa.

### 6.2 Ilman omaa autoa: taksi, vuokra-auto, yhteiskäyttöauto ja muut · koko L · ✅ ensimmäinen versio tehty (0.89); lisää lähteistettyjä hintoja puuttuu
**Versio 1 tehty 20.11.2026 (0.89):** matkaprofiili, taksi lähteistetysti (sovellus 20 € / puhelin 34,92 € per 10 km), vuokra-auto,
yhteiskäyttöauto ja kausilippu käyttäjän hinnoilla, kävely/pyörä 0 €, kaavio ja leikkauspisteet. Jäljellä alla luetellut lähteet.
Kysymys: missä ajomäärässä ja millaisilla matkoilla oma auto tulee halvemmaksi kuin "ei omaa autoa" -yhdistelmä.

**Periaate: matkaprofiili, ei pelkkä kilometrimäärä.** Käyttäjä kuvaa vuotensa matkoina, ja jokaiselle matkatyypille
valitaan halvin autoton tapa. Oma auto lasketaan nykyisellä laskurilla samalle kilometrimäärälle.

Matkatyypit (oletukset muutettavissa; määrä/vuosi ja pituus):
1. Lähiasiointi alle 3 km (kauppa, palvelut) → kävely, pyörä/kuormapyörä, kotiinkuljetus tai kuljetusrobotti, taksi.
2. Arkimatkat 3–25 km (työ, harrastukset) → joukkoliikenteen kausilippu, taksi, yhteiskäyttöauto.
3. Päiväretket 25–100 km → yhteiskäyttöauto tai vuokra-auto päiväksi, taksi.
4. Pitkät matkat yli 100 km (mökki, vierailut) → vuokra-auto (vuorokaudet), juna/bussi.
Oletusprofiili skaalataan niin, että kilometrit vastaavat käyttäjän ajomäärää, ja jakauma tulee Henkilöliikennetutkimuksesta.

**Mitä ihmiset ajavat (lähteet löydetty):**
- Henkilöliikennetutkimus 2021 (Traficom, Tutkimuksia ja selvityksiä 1/2023, päivitetty 31.5.2024):
  https://www.traficom.fi/files/media/publication/HLT_2021_p%C3%A4%C3%A4raportti.pdf
  - henkilöauton kuljettajana tehdyn matkan keskipituus 19,5 km (sama taso kuin 2016)
  - auton kuljettajan ja matkustajan matkat jakautuvat "varsin tasaisesti" pituusluokille 1–50 km (kuva 19, luvut kaaviosta)
  - kävelymatkoista 53 % alle 1 km; pyörämatkoista 81 % alle 5 km
  - noin 2,3 matkaa ja 35 km henkilöä kohden vuorokaudessa (hakuyhteenveto, tarkistettava raportista)
  - vuoden 2021 tuloksiin vaikutti korona; vertailukohta HLT 2016
- HLT-faktakortti pyöräliikenteen potentiaalista (päivitetty 12/2024): alle 5 km:n matkoista 42 % tehtiin autolla
  (tiedosto siirtynyt, haettava uusi osoite).
- Seuturaportit (Turku, Pori, Oulu, Kajaani, Päijät-Häme): kuljettajan matka 16–20 km, noin 1,1 matkaa/vrk.
- Avoin tehtävä: matkojen pituusjakauma luvuin (kuva 19 tai HLT:n taulukkopalvelu), mieluiten kuljettajan matkat.

**Hinnat:**
- Taksi: Traficomin taksiliikenteen hintaindeksi, neljännesvuosittain maakunnittain, esimerkkimatkat 2, 5, 10, 15, 20 ja
  25 km välitysten toteutuneista kyydeistä (menetelmä: tieto.traficom.fi "Uudistetun taksihintaindeksin metodologia").
  Uutinen 12.11.2024: 10 km:n kyyti sovelluksella 13–20 €, muuten tilattuna tyypillisesti 30–35 €
  (https://traficom.fi/en/news/regional-variation-taxi-service-prices-and-availability-continues).
  Avoin tehtävä: indeksin tuorein taulukko (euroa per esimerkkimatka, alueittain). Epäedullisin valinta = muuten kuin
  sovelluksella tilattu hinta? (päätös omistajalle: kumpi on "autolle epäedullisempi" – tässä halvempi taksi on autolle epäedullinen).
- Vuokra-auto: vuorokausihinta + km-raja + polttoaine. Lähde puuttuu (24Rent alk. 13 € / 2 h; isot vuokraamot hinnastoina).
  Etsittävä: hintavertailu (Taloustaito, Kuluttaja) tai usean vuokraamon hinnasto samalle päivälle.
- Yhteiskäyttöauto: tunti- ja km-hinta. Tuoreet hinnat puuttuvat (Taloustaito 2024 vertailu; vanhat minuuttihinnat 0,47–0,57 €).
  Saatavuus vain suurimmissa kaupungeissa – kerrotaan.
- Joukkoliikenne: kausilippu (HSL, Nysse, Föli, Waltti-kaupungit), hinnat liikennöitsijöiltä; vain kaupunkiseuduilla.
- Kotiinkuljetus / kuljetusrobotti: tilauskohtainen toimitusmaksu (S-kaupat, K-Ruoka, Starship). Starship: yli 1,5 milj.
  toimitusta Suomessa; oman kyselyn mukaan 64 % asiakkaista korvasi auton käytön (yrityksen oma tiedote, STT) – mainitaan
  yrityksen väitteenä. Robottikuljetukset laajenevat Alepoihin pääkaupunkiseudulla ja Lahteen.
- Kävely, pyörä, kuormapyörä, sähköavusteinen pyörä, invamopo: hankinta- ja ylläpitokulu vuodessa (lähteet puuttuvat;
  esim. kuluttajahintojen keskiarvo ja käyttöikä).

**Näkymä:** viivakaavio kuten nykyinen: oma auto vs. autoton yhdistelmä ajomäärän funktiona, leikkauspiste merkittynä.
Lisäksi taulukko: vuoden matkat ja niiden autoton hinta matkatyypeittäin. Aika (odottaminen, joukkoliikenteen hitaus)
ei ole rahaa laskurissa, mutta se kerrotaan; käyttäjä voi jättää matkatyypin pois tai pitää sen omalla autolla.

**Rehellisyys:** autoton vaihtoehto riippuu paljon asuinpaikasta (taksin saatavuus, ei yhteiskäyttöautoja maaseudulla).
Hinnat ja oletukset näkyvät perusteluissa; puuttuvat lähteet merkitään oletuksiksi.

**Päätettävää omistajan kanssa:** (1) mitkä vaihtoehdot ensimmäiseen versioon, (2) taksin hinta: sovellus vai muu tilaus
oletukseksi, (3) näytetäänkö vaihtoehto vain pienillä ajomäärillä (esim. alle 10 000 km) vai aina.

### 6.2.1 Autoton vaihtoehto 2: joukkoliikenne, pyöräily ja oma-aloitteinen ehdotus · koko M–L · ✅ tehty 19.12.2026 (versio 1.34; omistajan toive 18.12.2026)
- **Tehty:** 18 seudun lippuhinnat (Yle 15.11.2026, HSL 2027), kertalippu tai kausilippu, juna, sähköpyörä, päästöt ja vihje tulosten alla (`data/transit.json`).
- **Puuttuu yhä:** usean vyöhykkeen liput, tavallisen ja kuormapyörän kulu (lähde), kaupunkipyörät, kimppakyyti, kotiinkuljetus, pitkän matkan bussit,
  vuokra- ja yhteiskäyttöauton hinnat, perheen koko, lähde matkojen jakaumalle. Alla alkuperäinen suunnitelma.
- **Nyt (0.89):** joukkoliikenteen voi valita, mutta kausilipun hinta pitää kirjoittaa itse; kävely tai pyörä maksaa 0 €. Osio on suljettu eikä
  laskuri ehdota sitä.
- **Kulkutavat lähteistetyin hinnoin:**
  - joukkoliikenne: kuukausiliput suurimmilla seuduilla (HSL, Nysse, Föli, Oulu, muut Waltti-kaupungit) valikosta, juna ja bussi pitkille matkoille
  - pyörä, sähköpyörä ja kuormapyörä: hankinta, käyttöikä, huolto ja lataus vuodessa; työsuhdepyörä (luontoisetupäätöksessä oma kohtansa)
  - kaupunkipyörät ja sähköpotkulaudat, kimppakyyti, yhteiskäyttöauto ja kotiinkuljetus
  - myös päästöt kulkutavoittain (nyt autoton vaihtoehto vertaa vain euroja).
- **Laskuri ehdottaa vaihtoehtoa itse**, kun se on todennäköisesti järkevä: ajo on pääosin kaupunkiajoa (`city`) tai ajomäärä on pieni (`km`).
  Lyhyt vihje tulosten yhteyteen, esim. "Ajat vähän: ilman omaa autoa voisit säästää noin X € vuodessa", ja linkki osioon. Ehdotus:
  - näytetään vain, jos laskettu autoton yhdistelmä on oikeasti halvempi kuin vertailun halvin auto
  - rajat (esim. alle 8 000 km/v tai kaupunkiajoa yli 70 %) ovat oletuksia: perustele ne laskelmalla tai lähteellä ennen toteutusta
  - sävy tarjoava, ei saarnaava; vihjeen voi sulkea, eikä se tule takaisin
  - kerrotaan, että saatavuus riippuu asuinpaikasta ja että matka-aika ei ole mukana; maanteillä ajavalle vihjettä ei näytetä.
- Lähteet haettava: seutujen lippuhinnat (tarkistus vuosittain), pyörien hinnat ja käyttöikä, junien ja bussien keskihinnat, kulkutapojen
  päästökertoimet (esim. VTT/Lipasto tai Traficom), matkojen pituusjakauma (HLT, ks. 6.2).

### 6.3 Kahden auton taloudet · koko L · idea (FB-palaute 17.12.2026, omistaja: kirjataan)
- Lähtökohta: kommentoijalla "aina vähintään 2 autoa" (sähköauto + tilavampi bensa-auto, joka aikanaan vaihtuu sähköiseen
  pakettiautoon). Laskuri vertaa nyt autoja toistensa vaihtoehtoina, ei kotitalouden autoja yhdessä.
- Kysymykset, joihin vastattaisiin:
  1. **Kaksi autoa vs. yksi auto kaikkeen:** esim. pieni sähköauto arkeen + bensa-/dieselauto pitkille matkoille ja
     vetämiseen vs. yksi isompi auto (tai yksi auto + vuokra-auto pitkille matkoille, liittyy kohtaan 6.2).
  2. **Ajon jako autojen kesken:** kotitalouden kokonaisajomäärä ja kunkin auton osuus (esim. 70 % sähköautolla); kumpaa
     kannattaa ajaa enemmän ja mitä toinen auto maksaa seisoessaan (vero, vakuutus, arvonalenema ajosta riippumatta).
  3. **Kumpi auto vaihdetaan ensin:** vaihtolaskuri (vaihe 2) kotitaloustasolla.
- Toteutusluonnos: "Kotitalous"-näkymä, jossa 2–3 autoa omistetaan yhtä aikaa; kullekin oma vuotuinen ajomäärä (summa =
  kotitalouden ajo) ja omat tiedot; tulos = autojen kulut ja päästöt yhteensä. Vertailu: kotitalousyhdistelmä A vs. B
  (esim. "sähkö + bensa" vs. "yksi hybridi"). calc() toimii jo autokohtaisella ajomäärällä (km-parametri), joten laskenta
  on valmiina; työ on käyttöliittymässä, tallennuksessa ja jakolinkeissä.
- Lähteet tarvittaessa: Tilastokeskus / Traficom kotitalouksien autojen määrästä ja toisen auton ajomäärästä (taustaksi
  perusteluihin; esim. kuinka suuri osa kotitalouksista omistaa kaksi autoa ja paljonko kakkosauto ajaa).
- Päätettävää: oma näkymä vai lisävalinta nykyiseen vertailuun; montako yhdistelmää verrataan; tuleeko mukaan vuokra-auto.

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

### 7.5 Vakuutus kuljettajan iän ja bonuksen mukaan · koko M · lähde puuttuu
- Yle 21.10.2024: kolmen suuren yhtiön laskelmat 20-, 30- ja 40-vuotiaalle (uusi Corolla, Hämeenlinna, laaja kasko);
  20-vuotias maksaa "useita satoja euroja" enemmän kuin 30-vuotias, täydet bonukset 5–8 vuodessa. Luvut ovat
  infografiikassa, jota ei saatu luettua: https://yle.fi/a/74-20118095
- Taloustaidon vertailut käyttävät 57–59-vuotiasta täysillä bonuksilla (nykyinen oletus). Etsittävä vertailu, jossa
  sama auto eri ikäisille tai bonuksille, tai vakuutusyhtiöiden julkiset bonusasteikot.

## Vaihe 8 – Ideoita Autokalkulaattorista (Ilmastopaneeli ja SYKE, versio 1.10; omistaja 17.12.2026)

Vertailu: https://autokalkulaattori.fi/ (päivitetty 2023). Siellä ei ole lainaa, käytettyjä autoja eikä arvonalenemakäyrää;
nämä kolme ideaa puuttuvat meiltä.

### 8.1 Kulut ja päästöt omistusajan mukaan · koko M · ✅ tehty 17.12.2026 (versiot 1.01 ja 1.03: vuosikulu, kertyneet päästöt, näkymävalinta)
- Kuvaaja: keskimääräinen vuosikulu omistusvuosien mukaan (1–15 v) jokaiselle autolle, oma omistusaika merkittynä ja
  vuodet, joissa järjestys vaihtuu. Vastaa kysymykseen "kuinka kauan auto kannattaa pitää" ja tukee autonvaihtolaskuria.
- Myöhemmin samaan: kertyneet päästöt vuosittain (valmistus heti alussa, ajo vuosittain).

### 8.2 Ajotapa ja asuinpaikan ilmasto kulutukseen · koko M · vaatii lähteen
- Autokalkulaattorissa ajotapa ±10 % ja Suomen kartalta lämpötilakorjaus. Meillä talvi vaikuttaa vain toimintamatkaan
  (NAF El Prix). Tarvitaan lähde vuositason kulutusvaikutukselle alueittain (esim. VTT, NAF, Geotab, Motiva) sekä
  ajotavan vaikutukselle; ilman lähdettä ei toteuteta. Liittyy kohtaan 3.2.

### 8.3 Sähkön päästöt tulevaisuudessa ja skenaariot · koko M · vaatii lähteen
- Autokalkulaattorissa sähkön päästöt laskevat vuosittain valitun skenaarion mukaan (perus, vähähiilinen, ei kehitystä),
  elinkaarikerroin noin 95 g CO₂e/kWh. Meillä nykyinen 42 g/kWh koko omistusajan. Lähde-ehdokkaat: Fingrid, Energiateollisuus,
  Tilastokeskus, Ilmastopaneeli. Pessimistinen oletus: "ei kehitystä", skenaariot näkyviin. Selitä ero 95 vs 42 perusteluissa.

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
  -hakuun vain, jos löytyy avoin tarjousdata; yritysleasing yrittäjäosan mukana (vaihe 11).

## Vaihe 9 – Takaisinkutsut (omistaja 17.12.2026)

### 9.1 Mallin takaisinkutsut auton kortille · koko M · odottaa Traficomin käyttölupaa
- Lähde: Traficomin takaisinkutsutietokanta https://takaisinkutsut.traficom.fi/ (taustalla rajapinta /api/recall, ei
  dokumentoitu avoimeksi dataksi; käyttöehtoja tai lisenssiä ei löytynyt 17.12.2026). Omistaja kysyy luvan Traficomilta
  (viestiluonnos kirjoitettu 17.12.2026); ei toteuteta ennen vastausta.
- Aineisto 17.12.2026: 4 437 kutsua vuodesta 2002; kentät merkki, ajoneuvoluokka, mallit vapaana tekstinä, vian luokka ja
  kuvaus, alkamis- ja päättymispäivä, kampanjakoodi, kutsun koskemien autojen määrä Suomessa. Ei vuosimalleja.
  Huom: uusimman kutsun alkamispäivä oli vuodessa 2028 (todennäköisesti virhe lähteessä); tarkista päivämäärät.
- Näytetään vain tietona (kuten katsastustiedot), ei kustannuksiin: kutsujen määrä, yleisimmät vian luokat, aktiiviset
  kutsut ja kutsujen koskemat autot suhteessa mallin autokantaan. Muistutus käytetyn auton ostajalle tarkistaa avoimet kutsut.
- Mallien yhdistäminen likimääräinen (vapaa teksti, kuten inspection_for_page). Kerro sivulla, että kutsujen määrä kertoo
  myös valmistajan aktiivisuudesta, ei suoraan laadusta.
- Henkilötietoja (maahantuojien yhteyshenkilöt) ei tallenneta; vain mallikohtaiset luvut. Päivitys korkeintaan kuukausittain.

## Vaihe 10 – Kaasuautot (omistaja 17.12.2026: myöhemmin)

### 10.1 Kaasuautot (biokaasu / maakaasu) käyttövoimaksi · koko M–L · vaatii lähteet
- Nyt build.py powertrain() ottaa rekisteristä vain B, D, H, P ja E; kaasuautot jäävät malliluettelosta pois.
- ✅ Ensimmäinen askel tehty 17.12.2026: Traficomin ajoneuvojen avoin data 30.9.2026 (Ajoneuvorekisteri.zip, ladattu
  14.10.2026 päivitetty versio, sources/traficom_2026-10-14/), henkilöautot (M1):
  - Kaasuautoja 16 370 eli noin 0,6 % henkilöautoista (2,63 milj.). Käyttövoimakoodit 13 (8 264, esim. Octavia G-TEC,
    Ibiza TGI, Kamiq) ja 38 (8 109, bensiini + kaasu, esim. Golf, Passat, V70 Bi-Fuel, A3 g-tron); koodit tunnistettu
    mallien perusteella, Traficomin koodiston selitteet tarkistettava ennen toteutusta. Koodi 40 (4 404) on bensiini/etanoli
    (Ford Flexifuel ym.), ei kaasua. Lisäksi muutamia kymmeniä vanhoja nestekaasuautoja (koodit 34, 37, 42 ym.).
  - Ensirekisteröintivuodet: huippu 2019 (3 540 autoa, 2,6 % vuoden henkilöautoista), sitten lasku: 2022 1 482,
    2023 916, 2024 473, 2025 203 (0,2 %), 2026 (1–9/2026) 140. Uusia kaasuautoja ei juuri enää myydä; laskurille
    kiinnostavimpia ovat käytetyt 2017–2022 autot (noin 13 000).
  - Yleisimmät mallit (autoja, mediaaniajo km/v mittarilukemasta): Skoda Octavia 5 158 (18 500), VW Golf 2 347 (25 000),
    VW Passat 1 436 (32 300), Seat Leon 966 (17 700), Volvo V70 958 (37 100), Audi A3 676 (19 500), Seat Ibiza 426,
    VW Caddy 421, Mercedes-Benz B 345, VW Touran 325, Skoda Kamiq 297, Audi A4 292, Volvo V60 275, Volvo V90 253, Seat Arona 232.
  - Kaikkien kaasuautojen mediaaniajo noin 21 800 km/v (enemmän kuin bensiiniautoilla, lähellä dieseliä).
  - Eniten kunnissa Helsinki 1 860, Espoo 871, Jyväskylä 830, Tampere 808, Oulu 656 (tankkausasemat).
  - Johtopäätös: toteutus kannattaa vain käytettyjen autojen vertailuun; 15 yleisintä mallia kattavat 88 % (14 407 autoa).
- Tarvittavat tiedot, kullekin lähde: kaasun hinta €/kg ja sen historia (Tilastokeskuksen hintatilastossa ei ole; esim.
  Gasumin asemahinnat), kulutus kg/100 km ja bensiinin osuus kaksoispolttoaineautoissa (EEA / WLTP), käyttövoimaveron
  kaasuporras (ajoneuvoverolaki 1281/2003 tai tools/vehicle_tax.py:n lähde), päästöt erikseen biokaasulle ja maakaasulle
  (valinta kuten sähkösopimus; pessimistinen oletus maakaasu, ellei lähde kerro jakelun biokaasuosuutta).
- Arvonalenema, huolto ja renkaat kuten bensiiniautolla, ellei parempaa lähdettä löydy.

## Vaihe 11 – Pakettiautot (omistaja 18.12.2026: kirjataan)

### 11.1 Pakettiautojen vertailu · koko L · vaatii lähteet
- Lähtökohta: laskurissa on nyt vain henkilöautot (M1). Pakettiautot (N1) kiinnostavat sekä yrittäjiä että kotitalouksia
  (FB-kommentoija aikoo vaihtaa tilavamman bensa-auton Kia PV5 -tyyppiseen sähköpakettiautoon, ks. 6.3). Ilmastopaneelin
  Autokalkulaattorilla on erillinen paketti- ja kuorma-autojen versio, eli tarve on tunnettu.
- Data, jota tarvitaan (kaikki tarkistettava ennen toteutusta):
  1. **Malliluettelo:** Traficomin ajoneuvojen avoin data sisältää myös N1-luokan (sama Ajoneuvorekisteri.zip); build.py
     ottaa nyt vain M1:t. Mukaan mallit, määrät, käyttövoima, vuodet, ajomäärät ja kokonaismassa.
  2. **Kulutus:** EEA:n pakettiautojen CO₂-seuranta (oma aineistonsa, WLTP) ja OBFCM-todellinen kulutus pakettiautoille,
     jos aineistossa on tarpeeksi autoja; muuten oletus, merkitty.
  3. **Verot:** ajoneuvoveron perusvero ja käyttövoimavero pakettiautoille (ajoneuvoverolaki; peruste voi olla eri kuin
     henkilöautoissa) ja autovero (pakettiautoille omat säännöt). Selvitetään Finlexistä ja Verohallinnolta.
  4. **Arvonalenema:** Verohallinnon sovellettujen verotusarvojen taulukoissa on myös pakettiautoja; käyrä samalla
     menetelmällä kuin henkilöautoille (tools/budget_values.py).
  5. **Vakuutus, huolto ja renkaat:** pakettiautoille omat lähteet (vertailut, C-renkaiden hinnat); ilman lähdettä
     oletukseksi merkitty arvo.
- Yrityskäyttö: arvonlisäveron vähennysoikeus ja poistot muuttavat laskelmaa paljon; ensimmäinen versio voisi olla
  kotitalouden näkökulma (hinnat sis. alv) ja yrityskäyttö myöhemmin omana valintanaan.
- Käyttöliittymä: oma valinta "Henkilöauto / Pakettiauto" malliluetteloon ja Hae edullisin -hakuun (ristiinvertailu
  sallittu, esim. farmari vs. pakettiauto). Ehkä kuorman tai tilavuuden suodatin, jos rekisteristä saa tiedon.
- **Selvitys 18.12.2026** (✔ = luettu lähteestä, ? = tarkistettava ennen toteutusta):
  - ✔ **Rekisteri** (Traficom 30.9.2026, sama TieliikenneAvoinData-tiedosto kuin henkilöautoilla): N1 281 932 + N1G 55 441
    pakettiautoa. Käyttövoima: diesel 265 779, sähkö 7 811, bensiini 7 025, kaasu 938. Kentät: kaupallinenNimi (96 %),
    matkamittarilukema (90 %), kokonaismassa (99 %; 2 500 kg:aan 61 000, 3 000 kg:aan 132 000, 3 500 kg:aan 141 000),
    korityyppi (73 %), NEDC-CO₂ (64 %), WLTP-CO₂ (21 %). Yleisimmät: VW Transporter, Ford Transit ja Transit Custom,
    Mercedes Vito, Toyota Hiace ja Proace, Sprinter, Renault Trafic; lavallisina Hilux, Ranger, Amarok. Sähköiset:
    Toyota Proace 797, VW ID. Buzz Cargo 717 (+264), Citroën Jumpy 580, Ford Transit 510, Vito 474, ë-Berlingo 440,
    Kia PV5 160. Mallinimet ovat sotkuisempia kuin henkilöautoissa (mallimerkinnässä korityyppi), kaupallinenNimi parempi.
  - ✔ **Ajoneuvoveron perusvero** koskee myös pakettiautoja (ajoneuvoverolaki 1281/2003 10 §: M1, N1, M1G, N1G); CO₂:n
    mukaan, päästötiedottomille kokonaismassan mukaan (HE 144/2024: 170,82–580,35 €/v 1.1.2025 alkaen). ✔ Samat taulukot
    kuin henkilöautoilla (laki 571/2018, 10 §): 1 A WLTP-päästölle, 1 NEDC-päästölle, jos pakettiauto on otettu käyttöön
    1.1.2008 tai myöhemmin, muuten taulukko 2 (massa). Sähköauto = taulukon alin vero; ✔ 1.10.2021 jälkeen käyttöön
    otetuille sähkö- ja vetyautoille +64,97 €/v (yhteensä 171,18 €/v, sama kuin laskurin 17,8 c/pv) koskee myös
    pakettiautoja (HE 173/2026: "henkilö- ja pakettiautojen ajoneuvoveron perusveroa korotettiin").
  - ✔ **Käyttövoimavero** pakettiautolle 0,9 c/päivä kokonaismassan alkavalta 100 kg:lta (1281/2003 11 §, myös HE 144/2024),
    eli 3 000 kg:n dieselpaketti noin 99 €/v (henkilöauto 5,5 c → noin 600 €/v). ✔ Koskee myös sähköpakettiautoa: laki
    943/2018 11 §:ssä sähkön alemmat ja korotetut tariffit (nyt 1,9 c, 814/2024) ovat poikkeus henkilö- ja kaksikäyttöautojen
    kohtaan 1; pakettiauto on oma kohtansa 3 (0,9 c kaikille muille kuin bensiinikäyttöisille). HE 342/2026: 0,9 c vuonna
    2026. (Finlexin avoin data antaa vain alkuperäisen tekstin ja muutossäädökset; ajantasaista versiota ei rajapinnassa.)
  - ✔ **Tulossa:** HE 173/2026 (vireillä) keventää perusveroa 1.1.2028 alkaen lähinnä yli 10 vuotta vanhoille
    polttomoottoriautoille (keskimäärin noin 6 €/v), WLTP-taulukko 1 A ei muutu. HE 342/2026 (vireillä) on kokonaan uusi
    ajoneuvoverolaki 1.1.2028 alkaen; perusveron perusteet ja tasot ja pakettiautojen käyttövoimavero eivät sen mukaan
    muutu. → Kun lait hyväksytään, päivitetään tools/vehicle_tax.py (myös henkilöautojen taulukot) ja lakiviitteet.
  - ✔ **Autovero** pakettiautoille: täysi tai alennettu vero (autoverolaki 777/2020), CO₂-taulukot 1 A (WLTP) / 1 (NEDC),
    alennettu kokonaismassan mukaan (taulukot 2 ja 2A), sähkö- ja vetypaketti 0 %. Vero.fi, autoveroprosentit ajoneuvoille.
    Laskurissa autovero sisältyy hintaan, joten se vaikuttaa vain uusien hinta-arvioon. ✔ Alennetun veron ehdot (777/2020
    11 §, alkuperäinen teksti): N1, istuimet vain kuljettajan rivissä, kokonaismassa yli 2 500 kg ja joko kantavuus 680–999 kg
    ja teho/kokonaismassa enintään 0,05 kW/kg tai kantavuus vähintään 1 000 kg ja enintään 0,06 kW/kg. Vähennys
    prosenttiyksikköinä massan mukaan: taulukko 2 A (WLTP) 14,3 (2 501–2 550 kg) … 26,2 (3 451–3 500 kg), taulukko 2
    (NEDC) 9,8 … 21,7; vero vähintään taulukon alin. ? Onko taulukoita muutettu 2020 jälkeen.
  - ✔ **Arvonlisävero** (vero.fi, Ajoneuvon ja sen käyttökulujen arvonlisävero, 5.5.2026): pakettiauto (N1, enintään 3,5 t)
    vähennys hankinnasta ja käyttökuluista liiketoimintakäytön osuudelta; henkilöautolla vähennys vain, jos auto on
    yksinomaan vähennykseen oikeuttavassa käytössä (pienikin yksityisajo vie koko vähennyksen). Yleinen alv 25,5 %.
    Ajopäiväkirja tai vastaava selvitys. → Tämä on yrittäjälle pakettiauton suurin ero henkilöautoon.
  - ✔ **Tulovero** (vero.fi, ajoneuvojen kulut, 29.6.2022; veroilmoituksen täyttöohje): auto on elinkeinotoiminnan
    kalustoa, jos yli 50 % ajosta on liikeajoa; silloin todelliset kulut ja poistot (enintään 25 % menojäännöksestä,
    poistot ja pienhankinnat 1.1.2025), yksityiskäyttö tuloksi. 50 % tai alle: yksityisauto, elinkeinonharjoittaja ei voi
    maksaa itselleen verovapaata kilometrikorvausta vaan tekee lisävähennyksen (enintään 0,55 €/km 2026, 0,58 €/km 2027
    × liikeajon km). ✔ Kalustoon kuuluva auto poistetaan menojäännöksestä enintään 25 %/v (vero.fi: koneet, kalusto ja
    muu irtain käyttöomaisuus; liikeautot ovat elinkeinotoiminnan kalustoa). Määräaikainen 50 %:n korotettu poisto koski
    vain 2020–2025 hankintoja.
  - ✔ **Autoetu**: työnantajan henkilö- tai pakettiauton yksityiskäytöstä syntyy autoetu; pakettiautolla ei omia arvoja
    (Verohallinnon päätös luontoiseduista 2026, 17 §, koskee "henkilö- tai pakettiautoa"). Vapaa autoetu: ryhmä A
    (käyttöön 2024–2026) 1,5 % uushinnasta / kk + 285 € tai 0,19 €/km; B (2021–2023) 1,2 % + 300 € tai 0,20 €/km; C (ennen
    2021) 0,9 % + 315 € tai 0,21 €/km. Käyttöetu A 1,5 % + 105 € tai 0,07 €/km, B 1,2 % + 120 € tai 0,08, C 0,9 % + 135 € tai
    0,09. Uushinnasta vähennetään 3 400 €; sähköautolla −170 €/kk; työpaikkalataus 30 €/kk (lataushybridi 20 €). Vuoden
    2027 päätös on julkaistu: arvot päivitetään siitä ennen toteutusta.
  - **Kulutus (selvitys 18.12.2026):**
    - ✔ **Virallinen kulutus:** EEA "Monitoring of CO2 emissions from vans" (asetus 2019/631 7 art., Prod-ID DAT-130-en),
      vuodet 2012–2025; uusin 2025 Provisional 25.6.2026 (SQL-taulu co2vans_2025Pv27), katselin co2vans.apps.eea.europa.eu,
      kenttäkuvaus Table-definition-vans-2025-Provisional.xlsx (sdi.eea.europa.eu, record 1eab83c4-…). Sama rakenne kuin
      henkilöautoilla, joten Suomen rivit (WLTP-kulutus, sähkön Wh/km, toimintasäde, massa) haetaan samalla tavalla:
      katselimesta suodatus Country FI + "Download search results (CSV)" → sources/ ja tools/ev_range.py-tyyppinen skripti.
      ? Katselin ei auennut Clauden selaimesta 18.12. (yhteys estyi); omistaja voi ladata CSV:n, tai yritetään myöhemmin.
    - ✔ **Todellinen kulutus (OBFCM), komissio:** 2021-aineisto (SWD(2024) 59, 18.3.2024, luku 6.1.3, taulukko 13):
      6 581 bensa- ja dieselpakettia, alle 1 % N1-rekisteröinneistä, "merely indicative": ero dieselillä 16,5 %
      (+1,12 l/100 km, +29,4 g/km), bensalla 18,6 % (+1,13 l/100 km); N1-lataushybridit noin kolminkertainen (207 %).
      2022-aineisto (komission uutinen 26.7.2024): 85 000 vuonna 2022 rekisteröityä dieselpakettia (9 % rekisteröinneistä,
      painottuu raskaisiin), alustava ero noin 13 %, "insufficient to draw conclusions".
    - ✔ **TNO 2023 R12726V2** (4.4.2024, Alankomaat, Travelcard-tankkausdata, noin 70 000 dieselpakettia): todellinen ja
      WLTP-CO₂ melko vakaat vuoden 2020 puolivälistä; kasvu valmistusvuosina 2018–2020 selittyy painon kasvulla.
      Prosenttiluku vain kuvissa (3-5, 3-7), ei tekstissä.
    - ? **EEA:n OBFCM-tiedostot pakettiautoille:** "Real world emissions from cars and vans" -aineistossa on 2024-julkaisu
      (3.9.2026, kattaa 2024); henkilöautoille käytetään tiedostoja 2024_Cars_Aggregated.csv ja 2024_Cars_Raw.csv, joten
      vastaavat Vans-tiedostot ovat todennäköisiä. climate-energy.eea.europa.eu antoi 18.12. virheen 503: tarkistetaan
      myöhemmin, löytyykö valmistaja- ja mallikohtainen pakettiautojen ero (kuten data/eea_obfcm_2024_*.csv).
    - **Ehdotus oletukseksi**, jos mallikohtaista ei saada: dieselpakettien ero 16,5 % (komission 2021, suurempi kuin
      2022:n alustava 13 % = pessimistinen valinta), molemmat sivulla näkyviin. Vanhoille (NEDC) ICCT:n henkilöautojen ero
      on vain varaoletus ja merkitään sellaiseksi. Rekisterin NEDC/WLTP-CO₂ antaa virallisen kulutuksen, jos EEA:sta ei osumaa.
  - **Arvonalenema (selvitys 18.12.2026):** ✔ Verohallinto julkaisee pakettiautoille samat "sovelletut verotusarvot"
    -taulukot kuin henkilöautoille (vero.fi, Ajoneuvojen sovellettuja verotusarvoja, päivitetty 8.12.2026; vuodet 2016–2026,
    xls, vuosi = autoveropäätöksen vuosi, 2021 alkaen kuukaudet välilehdillä): pakettiautojen-sovelletut-verotusarvot-2026.xls
    (0,87 MB) ja -2025.xls (0,97 MB), kansio /contentassets/f3326d05d3954bed9c1686a17917754d/, ladattu sources/-kansioon
    18.12.2026. Sarakkeet samat kuin henkilöautoilla (Merkki, Malli, Käyttövoima, Korimalli, Kw, Istumapaikat, Kokonaismassa,
    Päätöspäivä, Ensirekisteröintipäivä, Ajokm/1000, Verotusarvo, Veroprosentti, Autovero).
    ✔ **Alustava käyrä** (tools/van_depreciation.py, sama menetelmä kuin data/depreciation.json): 6 609 päätöstä (päätösvuodet 2025 ja 2026);
    diesel 5 735, sähkö 522, bensa 166, kaasu 88. Yleisimmät Transit 1 708, Vito 959, Transporter 790, Sprinter 457, Hilux 338,
    Caddy 338. Diesel (5 336 päätöstä, 108 malliryhmää), %/v: 0–3 v 22,2 · 3–6 v 9,8 · 6–10 v 10,7 · 10–15 v 9,9 ·
    15–20 v 12,9 · yli 20 v 3,3 (vain 23 päätöstä, ei luotettava). Henkilöautot (bensa + diesel) 18,5 · 9,2 · 11,0 · 12,0 ·
    13,1 · 10,2: pakettiauto halpenee alussa nopeammin, myöhemmin hitaammin. Sähköpaketti (357 päätöstä, 16 ryhmää) 16,4 · 15,8 ·
    13,6 · 15,2 (0–2, 2–4, 4–6, 6+ v; vähän dataa). Mediaanikilometrit: 3–6 v 101 000, 6–10 v 159 000, 10–15 v 189 000
    (henkilöautoilla 5 v 85 000) → pakettiautoja ajetaan enemmän; ylikilometrien raja 15 000 km/v voi olla pakettiautolle
    väärä. Huom: tuontipakettien verotusarvot eivät kata kotimaassa uutena ostettuja, sama rajoitus kuin henkilöautoilla.
    → Lisää 2024-tiedosto (henkilöautoissa käytettiin 2024–2026), niin päätöksiä on enemmän.
  - **Vakuutus (selvitys 18.12.2026):** ? Pakettiautoille ei löytynyt riippumatonta hintavertailua (Taloustaito ja Moottori
    vertailevat vain henkilöautoja; vertailusivujen "80–1 000 €/v" ei kelpaa lähteeksi). Finanssivalvonnan liikennevakuutuksen
    kannattavuusselvitys 2019–2023 (14.1.2025) jakaa maksutulon vain asiakasryhmittäin (yksityiset, yritykset, luvanvarainen),
    ei ajoneuvoluokittain. Vaihtoehdot: (a) omistaja pyytää 3–4 vakuutusyhtiöltä verkkotarjouksen samalle esimerkkipaketille
    (Transit Custom / Transporter, yksityinen, 15 000 km) ja kirjataan päivä ja yhtiöt, kuten Taloustaito tekee; (b) siihen asti
    henkilöauton INS_DEF merkittynä oletukseksi "ei lähdettä pakettiautoille".
  - ✔ **C-renkaat** (Rengas365, 215/65 R16C eli Transit Customin, Vivaron ja Transporterin yleinen koko, luettu 18.12.2026,
    kuormitusindeksi ≥ 104 = C-rengas, €/kpl sis. alv): kesä n = 23, alakvartiili 136,88, mediaani 158,28 (Nokian Hakka Van
    179,24); pohjoismainen talvi (kitka + nasta) n = 10, alakvartiili 134,93, mediaani 152,55 (Hakkapeliitta C4 176,29, CR4
    177,34). Henkilöauton 205/55 R16 mediaanit (data/tyres.json levels, 19.11.2026) 98,13 ja 132,99 → pakettiauton
    rengaspari mediaaneilla 310,83 € vs 231,12 € = kerroin 1,34 (kesä 1,61, talvi 1,15). → Pakettiautolle tyreCost() × 1,34
    tai oma ankkuri (Nokian-pari 355,53 € Rengas365:ssa). Kulumismatka 30 000 km on henkilöautojen oletus; raskaan kuorman
    vaikutukselle ei löytynyt lähdettä. ✔ Ristiintarkistus Hintaoppaasta 18.12.2026 (alin hinta, 32 C-rengasta): talvi mediaani 158 €, kesä ja
    ympärivuotiset 133 €; samat Nokianit 177–180 € (Rengas365 176–179 €).
- ✅ Päätetty 18.12.2026: laskuri tehdään myös yrittäjille (alv-vähennys, poistot, verotus, kilometrikorvaus vs. yrityksen
  auto). Avoin: julkaistaanko yrittäjäosa heti avoimesti vai harkitaanko kaupallista mallia (omistaja pohtii; huom. AGPL,
  selaimessa ajettava koodi näkyy aina, ja työttömyysetuuden vaikutus).
- Päätettävää: tuleeko mukaan yhdistelmä 6.3:n kanssa (kakkosautona pakettiauto).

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

### 12.3 Pakettiautot yritysosioon · odottaa vaiheen 11 dataa
- Alv-vähennys käytön mukaan, alempi vero; yrittäjälle suurin hyöty.

## Muut laskurit ja vertailukohdat (kartoitus 20.11.2026)

Hyödyllisiä oletusten tarkistamiseen ja ideoiksi. Mikään löydetty ei yhdistä käytettyjä autoja, mallikohtaista todellista
kulutusta, elinkaaripäästöjä, avointa lähdekoodia ja näkyviä lähteitä samaan työkaluun.

- **bilbil.fi, Auton kustannukset** (Actus Analytics Group Oy, käytettyjen autojen kauppapaikka): kilpihaku, vakuutusarvio
  bonuksen ja iän mukaan, kilometrikorvausvertailu, pikalataus. Arvonalenema, huolto ja renkaat omia oletuksia. Ks. vaihe 7.
  https://bilbil.fi/laskurit/auton-kustannukset
- **Ilmastopaneeli / Traficom, Autokalkulaattori** (henkilöautot; päivitetty 6/2023, erillinen paketti- ja kuorma-autoille):
  1–6 uutta autoa, kumulatiiviset päästöt ja kustannukset 15 vuodelle, kotilaturin asennus mukana, akun vaihto 300 000 km:n välein
  (Moottori kyseenalaisti), sähkön elinkaarikerroin noin 95 g CO₂e/kWh laskevana. Vertailukohta laskurin 42 g/kWh:lle
  (suorat 26 + tuotantoketju 16) – tarkista ja mainitse ero perusteluissa.
  https://www.ilmastopaneeli.fi/autokalkulaattori/ ja käyttöopas tieto.traficom.fi (HENKILÖAUTOT_KÄYTTÖOPAS JA LASKENNAN PERUSTEET.pdf)
- **Ayvens Car Cost Index 2026** (27.4.2026, raportti, ei laskuri): 30 maata, 4 v huoltoleasing yritysasiakkaille, 30 000 km/v,
  Q4 2025 leasingtarjoukset; Suomi €/kk: pieni BEV 773 / bensa 806, keskikokoinen BEV 956 / bensa 988 / PHEV 972, suuri BEV 1 014 /
  bensa 1 120 / diesel 1 339 / PHEV 1 088. Hyvä tarkistuspiste uusille autoille suurella ajomäärällä (sisältää täyskaskon ja korot).
  https://www.ayvens.com/fi-fi/tietoa-meista/uutiset-ja-artikkelit/uutiset/car-cost-index-2026/
- **Taloustaito, sähkö vai bensa -kokonaiskustannuslaskuri** (oletukset näkyvillä: sähköauto 38 000 €, 18 kWh/100 km; bensa 30 000 €,
  6,5 l/100 km, 1,95 €/l). https://www.taloustaito.fi/vapaalla/2025/sahko-vai-bensa-tekoaly-laskee-kumpi-on-edullisempi/
- **Traficom Autovertaamo**: uusien autojen kulutus, päästöt ja ajoneuvovero, vertailu omaan rekisteröityyn autoon.
- **Valmistajien laskurit** (esim. Kia): vain energiakulut.
- **EU Alternative Fuels Observatory, kuluttajalaskuri** (Euroopan komissio): kustannus ja CO₂ käyttövoimittain.
  https://alternative-fuels-observatory.ec.europa.eu/consumer-portal/calculator
- **autocosts** (avoin lähdekoodi, GPL-3.0, 30+ maata): kuluttajan auton kokonaiskulut, ei päästöjä. https://github.com/jfoclpf/autocosts
- **BEUC-raportit** (Euroopan kuluttajajärjestö, 2021 ja 2025): käytetyn täyssähköauton kokonaiskustannus edullisin; raportteja,
  ei laskureita. Hyvä lähde perusteluihin. https://www.beuc.eu/reports/cost-zero-emissions-cars-europe
- **NMN TCO Calculator** (Benelux), **Fleet News / Cap hpi** (Iso-Britannia, kaupallinen data), **ADAC Autokosten** (Saksa; jo lähteenä).

Ideoita kartoituksesta: (1) vertaa omat oletukset Autokalkulaattorin ja Ayvensin lukuihin ja kerro ero perusteluissa;
(2) kotilaturin asennus valinnaiseksi kuluksi sähköautolle (lähde tarvitaan); (3) BEUC 2025 käytettyjen autojen
kokonaiskustannuksista perusteluihin.

## Ylläpitokalenteri

**Ajastettu 18.12.2026** (omistajan toive). Clauden ajastukset omistajan koneella tarkistavat ja raportoivat, mutta eivät muuta mitään:
tammikuun tarkistus 10.1. (verot, autoetu, leasing, verotusarvot), lokakuun tarkistus 5.10. (renkaat ja uudet kaupat, vakuutukset, EEA, korot,
kotilaturi, talvitestit) ja lakiseuranta 15.2., 15.5., 15.8. ja 15.11. Varmistuksena GitHub avaa muistutuksen 12.1. ja 7.10.
(`.github/workflows/yearly-reminder.yml`), vaikka kone olisi kiinni. Luvut päivitetään laskuriin vasta omistajan hyväksyttyä ne.

- Rengashinnat (data/tyres.json): tarkista kerran vuodessa syksyllä, samat renkaat ja kaupat, ja kirjaa päivämäärä. Vertaa aina vähintään
  kahteen muuhun kauppaan (kenttä `cross_check`; omistaja 18.12.2026). Hintatasot laskettiin 18.12.2026 kolmesta lähteestä (`levels.compare`); käytössä suurin.
  **Etsi samalla, onko markkinoille tullut uusia, mahdollisesti edullisempia rengaskauppoja** (omistaja 18.12.2026): hae hintavertailuista
  (Hintaopas, Easy Garagen kauppavertailu) ja hakukoneella, lisää luotettavat vertailuun ja laske tasot uudelleen. Nyt tarkistetut: Rengas365,
  giga-rengas.fi, Hintaopas, Rengas Online, 1001renkaat, eRenkaat, Renkaat Vaihtoon, Skruvat, Vianor.

| Milloin | Mitä | Miten |
|---|---|---|
| Kuukausittain 5. pv | Polttoaine- ja sähköhinnat | Automaattinen (GitHub Actions) |
| Touko–heinäkuu | Katsastustilasto | Automaattinen (20. pv) |
| Kerran vuodessa, alkuvuosi | Verohallinnon verotusarvot → hinta-arviot | `tools/budget_values.py --write`, tiedostot latauksena |
| Kerran vuodessa, syksy | EEA:n rekisteri (kulutus, toimintasäde) | Tietokatselimen CSV:t, `tools/ev_range.py` |
| Kerran vuodessa, tammikuu | Kilometrikorvaus, yrittäjävähennys, autoedun arvot, yhteisövero ja sairausvakuutusmaksu | Verohallinnon päätökset; `KM_ALLOW`, `ENTR_DED`, `BENEFIT`, `SAVA`, `CORP`, `DIVID` sivupohjassa ja tests/calc_reference.py |
| Kerran vuodessa, syksy | Renkaiden hinnat ja hintatasot; **uudet, edullisemmat rengaskaupat** | `data/tyres.json` (`cross_check`, `levels.compare`), ohje yllä |
| **Vähintään kerran vuodessa, tammikuu** (omistaja 18.12.2026) | Leasingvaihtoehdot: tarjoajat, ehdot ja hinnat | `data/leasing.json` käsin tarjoajien sivuilta: päivitä `read`, `valid` ja tarjoukset. Useimmat tarjoukset päättyvät 31.12.2026. Koontiskripti varoittaa yli vuoden vanhoista tiedoista, ja sivu merkitsee päättyneet tarjoukset itse |
| Kerran vuodessa | VCA:n WLTP-vaiheet | `tools/city_ratio.py` |
| Kerran vuodessa | Vakuutusvertailut, maahantuojien hinnastot, Suomen Pankin korot | Käsin, lähdelinkit päivitetään |
| Kerran vuodessa | Julkisen latauksen osuus ja hinta; renkaanvaihdon hinta | Traficomin markkinakatsaus (`pubShare`, `pPub`), Vianorin hinnat (`SWAP`) |
| Rekisterin päivittyessä | Mallien kokonaismassat | `tools/car_mass.py <rekisteri.csv>` |
| Kerran vuodessa, tammikuu | Joukkoliikenteen liput, junan hinta ja sähköpyörä | `data/transit.json` käsin: liikennöitsijöiden hinnastot, VR:n tilinpäätös, Traficomin rataliikenne |
| Lain muuttuessa | Ajoneuvoverotaulukot | `tools/vehicle_tax.py` |

## Mitä ei tehdä nyt

- Ei uusia asetuksia ilman, että ne liittyvät yllä oleviin kokonaisuuksiin.
- Ei kaupallisia rajapintoja, mainoksia, seurantaa tai kirjautumista.
- Ei lukuja ilman lähdettä; jos lähdettä ei ole, oletus merkitään oletukseksi.

## Ehdotettu järjestys

1. Laskennan testisarja (1.1) ja pienet korjaukset (1.2).
2. Autonvaihtolaskuri, raha (2.1).
3. Autonvaihtolaskuri, päästöt (2.2) – vaatii omistajan päätöksen rajauksesta.
4. Palautekanava (4.1) ja hakukonenäkyvyys (4.3).
5. Epävarmuusskenaariot (3.1).
6. Käyttäjätestaus (4.2) – tulokset ohjaavat vaiheita 3.2 ja 5.
