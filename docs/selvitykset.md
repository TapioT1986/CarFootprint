# AutonKulut.fi – taustaselvitykset avoimiin kohtiin

Lähteet, luvut ja havainnot, joita tarvitaan, kun [ROADMAP.md](../ROADMAP.md):n avoimia kohtia toteutetaan. Siirretty Roadmapista
19.12.2026. Luvut on luettu merkittynä päivänä: tarkista ne ennen toteutusta.

- [Pakettiautot (11)](#pakettiautot-11)
- [Kaasuautot (10)](#kaasuautot-10)
- [Ilman omaa autoa (6.2 ja 6.2.1)](#ilman-omaa-autoa-62-ja-621)
- [Takaisinkutsut (9.1)](#takaisinkutsut-91)
- [Muut laskurit](#muut-laskurit-ja-vertailukohdat-kartoitus-20112026)

## Pakettiautot (11)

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
- ✅ Päätetty 18.12.2026: laskuri tehdään myös yrittäjille, avoimesti ja AGPL-lisenssillä. Yritysosio on valmis (vaihe 12), ja
  pakettiautot liitetään siihen kohdassa 12.3.
- Päätettävää: tuleeko mukaan yhdistelmä 6.3:n kanssa (kakkosautona pakettiauto).

## Kaasuautot (10)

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

## Ilman omaa autoa (6.2 ja 6.2.1)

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

## Takaisinkutsut (9.1)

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

## Muut laskurit ja vertailukohdat (kartoitus 20.11.2026)

Hyödyllisiä oletusten tarkistamiseen ja ideoiksi. Mikään löydetty ei yhdistä käytettyjä autoja, mallikohtaista todellista
kulutusta, elinkaaripäästöjä, avointa lähdekoodia ja näkyviä lähteitä samaan työkaluun.

- **bilbil.fi, Auton kustannukset** (Actus Analytics Group Oy, käytettyjen autojen kauppapaikka): kilpihaku, vakuutusarvio
  bonuksen ja iän mukaan, kilometrikorvausvertailu, pikalataus. Arvonalenema, huolto ja renkaat omia oletuksia. Ks. [arkiston](roadmap-arkisto.md) vaihe 7.
  https://bilbil.fi/laskurit/auton-kustannukset
- **Ilmastopaneeli / Traficom, Autokalkulaattori** (henkilöautot; hinnat päivitetty 27.5.2026, erillinen paketti- ja kuorma-autoille):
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

**Suomalaiset kuluttajalaskurit, kartoitus 19.12.2026.** Päivä = verkkotunnuksen rekisteröinti (rdap.fi, .com Verisign), ei välttämättä laskurin
julkaisupäivä. Tämä repositorio luotiin 11.11.2026. Missään näistä ei ollut valmistuksen päästöjä; ne ovat vain Autokalkulaattorissa.

| Laskuri | Rekisteröity | Mitä laskee |
|---|---|---|
| autokulut.com | 8.4.2026 | 150+ mallia, uudet ja käytetyt; arvonalenema malleittain markkinahinnoista, katsastustilastot huoltoarvioon, yksi auto kerrallaan |
| bilbil.fi | 24.9.2026 | enintään 3 autoa, rekisterikilpihaku, vakuutus iän ja bonuksen mukaan, kilometrikorvaus; arvonalenema, huolto ja renkaat omia oletuksia |
| talouslaskurini.com | 9.10.2026 | enintään 5 itse syötettyä autoa, rahoitus, leasing, autoetu |
| evuutiset.fi | 7.5.2026 | sähköauto vs. polttomoottori, 1–10 vuotta; mainoslinkkejä |
| nopealaskuri.fi | ei tietoa | käyttövoimien vertailu keskiarvoilla, myös kaasu; mainoksia |
| autoilunkulut.fi | 27.7.2026 | yhden auton kuukausikulu käsin syötetyistä luvuista; kumppanuuslinkkejä |
| autolaskuri.fi | 29.10.2025 | energia, vero, laina ja käsin lisätyt kulut; mainoksia |
| laskuriplus.fi | 29.6.2026 | yksi auto, prosentti arvonalenemalle (osa 143 laskurin sivustoa) |
| sahkoautolaskuri.fi | 8.9.2025 | lataus, kulutus, sähkö vs. diesel ja bensa, leasing |
| autoluotsi.fi | 8.11.2026 | vain energia ja käyttövoimavero |

Artikkeleita ilman varsinaista laskuria: omago.fi, kultainto.com, xydata.fi. Avoin koodi: rebe/EV-TCO-costcalculator (GitHub 14.2.2026, 53 autoa, ei
käyttöliittymää). Lähin vertailukohta on autokulut.com: kannattaa verrata muutaman yleisen mallin tuloksia.

Ideat kartoituksesta: ✅ oletusten vertailu Autokalkulaattoriin ja Ayvensiin (perustelut, "Vertailu muihin laskureihin") ja ✅ kotilaturi
(versio 0.91). Tekemättä: BEUC 2025 käytettyjen autojen kokonaiskustannuksista perusteluihin (ROADMAP, pienet korjaukset).
