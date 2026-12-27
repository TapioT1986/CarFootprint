# AutonKulut.fi – kehityssuunnitelma

Päivitetty 19.12.2026 (versio 1.41). Tässä tiedostossa on vain se, mitä on tekemättä, sekä ylläpitokalenteri.

- **Tehdyt kohdat** alkuperäisine teksteineen: [docs/roadmap-arkisto.md](docs/roadmap-arkisto.md)
- **Lähteet ja selvitykset** avoimiin kohtiin: [docs/selvitykset.md](docs/selvitykset.md)

Kohtien numerot ovat pysyviä tunnisteita, koska koodi ja muistutukset viittaavat niihin. Numero ei kerro järjestystä.
Koko: S = pieni, M = keskikokoinen, L = suuri.

## Suunta

**Tavoite:** tavallinen autoilija saa muutamassa minuutissa puhelimella luotettavan vastauksen kahteen kysymykseen: paljonko autoni
maksaa ja päästää vuodessa, ja kannattaako se vaihtaa.

Laskenta on nyt kattava. Suurin riski on monimutkaisuus: tallennettavia yleisasetuksia oli marraskuun puolivälissä 19 ja nyt 46 (osa
piilossa). Siksi seuraavaksi:

1. **Yksinkertaista** se, mitä käyttäjä näkee ensin (ensimmäinen vaihe tehty versiossa 1.36).
2. **Testaa oikeilla ihmisillä** ja vertaa lukuja oikeiden omistajien kuluihin.
3. **Tee laskuri tunnetuksi**, kun kaksi ensimmäistä ovat kunnossa.

**Säännöt uusille ominaisuuksille**
- Uusi asetus lisätään vain, jos se vastaa käyttäjän oikeaan kysymykseen. Samalla katsotaan, mitä voi poistaa tai piilottaa.
- Virheet ja lakimuutokset korjataan aina heti. Omistaja voi ottaa minkä tahansa kohdan tehtäväksi ohi järjestyksen.

**Periaatteet:** lisenssi AGPL, myös yritysosio avoimesti; avoimet lähteet suorine linkkeineen; epäedullisempi oletus, kun on valittava;
ei mainoksia, seurantaa, kirjautumista eikä maksullisia rajapintoja; ei lukuja ilman lähdettä, tai ne merkitään oletuksiksi.

**Mistä näemme, että suunta on oikea** (luvut tilastosivulta noin kerran kuussa)

| Mittari | Mitä toivotaan |
|---|---|
| Osuus avaajista, jotka muuttavat ajomäärää tai valitsevat mallin | Kasvaa, kun alku yksinkertaistuu |
| Peukut ylös suhteessa peukkuihin alas | Kasvaa |
| Pikatesti (4.2) | Testaaja pääsee tulokseen ilman apua |
| Automaattiset virheilmoitukset | Ei uusia julkaisujen jälkeen |

Yksinkertaistettu alku julkaistiin 19.12.2026. Tilastosivulla näkyy 90 päivää, joten verrataan lukuja ennen ja jälkeen sen päivän tammikuussa.

## Ehdotettu järjestys

| | Kohta | Kuka | Koko |
|---|---|---|---|
| 1 | **4.2** Pikatesti 2–3 tutulla uudella sivulla | Omistaja | S |
| 2 | **15.4** Hakukoneoptimointi, kohta 1 (ilmoittaminen hakukoneille) | Omistaja, Claude opastaa | S |
| 3 | **13.1** Yksinkertaistamisen jatko pikatestin havaintojen mukaan | Claude, omistaja hyväksyy ehdotuksen | S–M |
| 4 | **Tammikuun tarkistus** 10.1.: verot, autoetu, leasing, lippuhinnat | Claude, omistaja hyväksyy | S |
| 5 | **14.1** Vertailu toteutuneisiin kuluihin | Molemmat | S–M |
| 6 | **15.1** Laskuri tunnetuksi | Omistaja, Claude luonnostelee | S |
| 7 | **5.4** Pysäköinti | Claude | S |
| 8 | **6.3** Kahden auton taloudet tai **11.1** pakettiautot | Claude, omistaja valitsee | L |

**Pienet korjaukset seuraavan sivujulkaisun yhteydessä**
- "Vertailu muihin laskureihin" (`m-cmp`) tarkistetaan uudelleen, koska Autokalkulaattorin hinnat päivitettiin 27.5.2026.
- BEUC 2025 -raportti käytettyjen autojen kokonaiskustannuksista perusteluihin.

## Odottaa jotakuta muuta

| Mitä | Ketä tai mitä odotetaan | Kohta |
|---|---|---|
| Pakettiautojen kulutus, vanhojen sähköautojen toimintasäde | EEA:n ja fueleconomy.govin palvelut ovat katkolla (18.12.2026 alkaen); päivittäinen tarkistus ajastettu | 11.1, 6.4 |
| Takaisinkutsut kortille | Traficomin lupa; omistaja kysyy | 9.1 |
| Pakettiautojen vakuutushinnat | Omistajan 3–4 verkkotarjousta samalle esimerkkiautolle | 11.1 |
| Uusi ajoneuvoverolaki | Eduskunta: HE 173/2026 ja HE 342/2026, voimaan 1.1.2028 | 11.1 |

## Avoimet kohdat

### Vaihe 13 – Helppokäyttöisyys

#### 13.1 Sivun alun yksinkertaistaminen · koko M · julkaistu 19.12.2026 (versiot 1.36, 1.38 ja 1.39), jatko pikatestin mukaan
- Tehty: kaupunkiajo ja rajaukset, leasing ja työsuhdeauto, sähköauton akku ja Lisäasetusten viisi osaa ovat avattavien otsikoiden takana, ja
  otsikko kertoo muutettujen asetusten määrän. Puhelimella (390 px) tulososio alkaa nyt 4,2 ruudun päässä (ennen 5,5), ja ennen
  tuloksia näkyy 19 kenttää (ennen 37).
- 1.38: oma auto kysytään heti, ja tulos kerrotaan ensin selkokielellä. 1.39: perustelut avattavina otsikoina ja esimerkkiautot tiiviinä
  kortteina puhelimella. Koko sivu lyheni puhelimella 52 ruudusta noin 12:een, ja tulokset alkavat 3 ruudun päässä.
- 1.41 (omistajan ehdotus): alapalkki myös tietokoneella, mukana autojen erot ja Jaa vertailu -nappi. Palkkiin ei lisätä muita toimintoja.
- 1.49 (käyttäjäpalaute 21.12.2026: sivu vaikutti sekavalta): nykyisen auton vuosikulu näkyy heti auton valinnan jälkeen, erittely perusteineen ja omine lukuineen on
  otsikon Kuluerittely takana (omistajan toive), ja vasta sen jälkeen tulevat vaihdon säästö ja hintahaarukka. Seurataan pikatestissä, löytyykö erittely.
- 1.50 (käyttäjäpalaute 21.12.2026, vanhojen ja halpojen autojen omistajat): kasko ja huolto auton arvon mukaan, esimerkit budjettiin, Ilman lainaa ja auton pituus. Ks. arkisto.
- Jatko seuraavan pikatestin (4.2) havaintojen mukaan. Ehdolla: samat vuosiluvut ovat sekä selkokielisessä listassa että tuloskorteissa.
- Reunaehdot: ominaisuuksia ei poisteta ilman tarkkaa harkintaa (omistaja 19.12.2026), eivätkä laskennan tulokset, tallennukset ja vanhat
  jakolinkit muutu. Omistaja näkee ehdotuksen kuvina ennen julkaisua.

#### 4.2 Käyttäjätestaus, kevyt malli · koko S · omistajan työ · 1 testaaja 2–3:sta, kesken
- 2–3 tuttua, 5 minuuttia, yksi tehtävä: "paljonko oma autosi maksaa vuodessa". Ohje: [docs/kayttajatestit.md](docs/kayttajatestit.md).
- Kirjaa muistiinpanoihin sivun versio (näkyy sivun yläosassa).
- **1. testi 19.12.2026** (versio 1.36, puhelin, testaaja ei aja autoa eikä tunne autoilun kuluja, 15 min):
  - ✅ 1.37: käyttövoima ei näkynyt tuloksissa; vieritys liikutti ajomäärän säädintä vahingossa; alapalkki ymmärrettiin tuloksiksi, joten sen
    autot vievät nyt tuloskortille. Samalla viivakuvaajat saivat selitteen, joka puuttui kokonaan.
  - ✅ 1.38: oman auton lisäämisen löytäminen kesti yli 7 minuuttia (nyt ensimmäinen kenttä); tulosten merkitys valkeni vasta noin 10 minuutin kohdalla
    (nyt ensin selkokielellä); hinta ja nykyinen arvo jäivät huomaamatta (oman auton arviot nyt sinisellä). Seurataan seuraavassa testissä.
  - ✅ 1.43 (palaute 20.12.2026, iPhone): Toyota Avensista ei löytynyt. Luettelosta puuttui 200 mallia, jotka loppuivat ennen WLTP-mittausta; lisätty.
  - Seuraavaksi testaajaksi joku, joka omistaa auton: silloin nähdään, mikä johtuu sivusta ja mikä aiheen vieraudesta.
- Uusi pikatesti ison muutoksen jälkeen tai jos tilasto huononee. Kun ensimmäinen testi on pidetty, merkitse se tehdyksi tämän kohdan
  otsikkoon samalla merkinnällä kuin arkistossa, niin maanantain muistutus loppuu.

#### 13.3 Näin käytät laskuria -ohje · koko S · omistajan toive 19.12.2026 · julkaistu versiossa 1.40, seurataan testissä
- **Ratkaisu:** yksi avautuva ohje sivun alussa, ei monta erillistä ohjetta eri puolilla sivua. Kiinni se on yhden rivin korkuinen. Vierivässä
  palkissa on pikalinkki "Ohje", joka avaa sen mistä kohtaa sivua tahansa.
- **Sisältö:** viisi vaihetta (oma auto, ajomäärä, arvon tarkistus, vertailtavat autot, tulos) ja niiden alla vaikeat kohdat omina avattavina
  aiheinaan: mitä summa tarkoittaa, kannattaako vaihtaa, arviot ja perustelut, mistä löytyvät harvinaisemmat asetukset, mihin tiedot tallentuvat.
- **Vaikean kohdan vieressä** on ohjeeseen vievä linkki vain, jos testi osoittaa sen tarpeelliseksi. Ensimmäinen: "Mitä summa tarkoittaa?"
  tuloksen yhteydessä (1. testissä merkitys valkeni vasta 10 minuutin kohdalla).
- **Säännöt:** alle 400 sanaa suomeksi, ei laskentaperusteita (ne ovat kohdassa Näin laskenta toimii). Painikkeiden nimet tarkistaa savutesti,
  jotta ohje ei vanhene huomaamatta.
- Seurataan seuraavassa pikatestissä: avaako testaaja ohjeen, ja jääkö jokin kohta silti epäselväksi. Uusi linkki lisätään vain havainnon perusteella.

#### 13.2 Saavutettavuus · koko S–M
- Kunnossa: kosketuskohteet vähintään 44 px, kenttien nimet, tekstin kontrasti (viimeisin korjaus 1.351).
- Testaamatta: ruudunlukija, pelkkä näppäimistö (erityisesti kaksipäiset liukusäätimet) ja kaavioiden tekstivastineet.

### Vaihe 14 – Luotettavuus ja jatkuvuus

#### 14.1 Vertailu toteutuneisiin kuluihin · koko S–M
- Laskuri valitsee lähes aina autolle epäedullisemman luvun. Yksittäin se on perusteltua, mutta yhdessä valinnat voivat nostaa
  loppusumman liian suureksi.
- Verrataan laskurin summaa 5–10 oikean auton toteutuneisiin kuluihin (omistaja ja tutut, ilman henkilötietoja) ja tilastoihin
  (Tilastokeskuksen kulutustutkimus). Ero kerrotaan perusteluissa.

#### 14.2 Jatkuvuus · koko S · osin omistajan työ
- Laskurilla on yksi ylläpitäjä. Kirjataan lyhyt ohje: mitä tapahtuu itsestään, mitä pitää tehdä vuosittain ja mitä sammuu, jos kukaan
  ei tee mitään.
- Tiedossa: palautteen GitHub-avain vanhenee 19.11.2027 (muistutus 19.10.2027). Omistaja tarkistaa Nordwebistä, milloin autonkulut.fi
  pitää uusia ja uusiutuuko se itsestään.

#### 14.3 Koodin jakaminen osiin · koko M
- `tools/template.html` on noin 3 560 riviä. Laskennan, tekstien ja käyttöliittymän erottaminen omiksi tiedostoikseen helpottaisi muutoksia;
  koontiskripti yhdistäisi ne edelleen yhdeksi sivuksi. Käyttäjälle mikään ei muutu.
- Tehdään vasta, kun alku (13.1) on vakiintunut, ja varmistetaan vertaamalla kaikki tulokset edelliseen versioon.

#### 14.4 Yksityisyystiedot yhteen paikkaan · koko S
- Sivu kertoo jo, mihin palaute menee ja mitä käytöstä lasketaan, mutta tiedot ovat kahdessa paikassa ja automaattiset virheilmoitukset
  kolmannessa. Kootaan ne yhdeksi lyhyeksi kohdaksi.

### Vaihe 15 – Näkyvyys

#### 15.1 Laskuri tunnetuksi · koko S · omistaja, Claude luonnostelee
- Avoimen datan sovellusgalleria, oppilaitosten opiskelijatyöt ja autoilijoiden verkkoyhteisöt (kunkin sääntöjen mukaan).

#### 15.4 Hakukoneoptimointi · koko S–M · osin omistajan työ · uusi 19.12.2026
Havainto 19.12.2026: haulla "auton kulut" sivua ei näy Googlen eikä DuckDuckGon ensimmäisellä sivulla; haulla "autoilunkulut" DuckDuckGo
näyttää sen englanninkielisellä otsikolla. Verkkotunnus on rekisteröity 17.12.2026, joten osa näkymättömyydestä johtuu uutuudesta.
- **Tehty (4.3):** otsikko ja kuvaus, canonical, schema.org, noscript-teksti, sitemap.xml, ohjaukset vanhasta osoitteesta ja www-osoitteesta.
- **1. Google Search Console ja Bing Webmaster Tools** (omistaja, Claude opastaa): sivukartan lähetys ja indeksointipyyntö. Näyttää myös, onko
  sivu indeksissä ja millä hauilla se löytyy. Ei muutoksia sivuun eikä seurantaa.
- ✅ 1.38 **2. Suomi oletuskieleksi:** sivu valitsee kielen selaimen mukaan, joten englanninkielinen hakurobotti saa englanninkielisen sivun.
  Englanti napista ja omalla osoitteella (?lang=en, hreflang).
- ✅ 1.38 **3. Otsikko ja kuvaus hakusanojen mukaan:** sana "laskuri" puuttuu molemmista. Esim. "Auton kulut -laskuri: mitä auto maksaa vuodessa? |
  AutonKulut.fi". Samat sanat luontevasti sivun pääotsikkoon.
- **4. Tekstisivut yleisiin kysymyksiin**, omilta laskelmilta ja lähteineen: "paljonko auto maksaa vuodessa / kuukaudessa", "auton kustannukset
  kilometriltä", "sähköauto vai bensa", "kannattaako vanha auto pitää". Hakutulosten kärjessä on enimmäkseen artikkeleita. Muutama hyvä sivu
  riittää; ei massatuotettua tekstiä, ja luvut päivitetään vuosittain.
- **5. Linkit muilta sivuilta** (15.1, 15.2): avoimen datan galleria ja muut luotettavat sivut.
- ✅ 1.38 **6. robots.txt**, jossa sivukartan osoite (pieni; puuttuminen ei estä indeksointia).
- Mittari: näyttökerrat ja klikkaukset Search Consolessa, tarkistus noin kuukauden välein.

#### 15.2 Yhteistyö · koko S · omistaja
- Luontevia ovat julkiset ja voittoa tavoittelemattomat tahot (tutkimus, energianeuvonta, talousneuvonta). Autokaupat, rahoitusyhtiöt ja
  vakuutusyhtiöt eivät sovi maksaviksi kumppaneiksi. Nimet ja yhteystiedot ovat omistajan muistiinpanoissa, koska kehenkään ei ole
  vielä otettu yhteyttä.

#### 15.3 Ruotsinkielinen versio · koko M · idea
- Vaatii äidinkielisen tarkistajan ja lisää ylläpidettävää tekstiä. Vasta, kun suomenkielinen teksti on lyhentynyt (13.1).

### Laskennan tarkkuus (vaiheet 3, 5, 7 ja 8)

#### 5.1 Käyttöikä katsastustiedoista oletukseksi · koko S–M
- Nyt katsastuksiin perustuva käyttöikä on vain tietona (omistajan valinta 11/2026) ja käytössä Ajan auton loppuun -tilassa (8.4).
- Siellä arvio on varovainen: mediaani miinus ikä. Tarkempi olisi ehdollinen jo saavutettuun ikään.

#### 5.2 Huollon ja korjausten lähde · koko M · vaatii lähteen
- Kulujen kasvu ajokilometrien mukaan on yhdysvaltalainen (Consumer Reports). Etsitään suomalainen tai eurooppalainen.

#### 5.3 Lisäkilometrin hinta · koko S–M · vaatii lähteen
- Arvonaleneman ajomääräkorjaukselle 0,2 % / 1 000 km ei ole lähdettä. Kun se ja 5.2 löytyvät, tuloskortin €/km voi näyttää
  lisäkilometrin hinnan.
- Sähkön tuotantoketjun 16 g/kWh on tarkistettu vain toissijaisesta lähteestä; luetaan alkuperäinen (Moro ja Lonza 2018).

#### 5.4 Pysäköinti · koko S · uusi 19.12.2026
- Asukaspysäköinti, autopaikan vuokra ja maksullinen pysäköinti puuttuvat kokonaan. Ne vaikuttavat eniten kaupungissa ja vertailussa
  autottomaan vaihtoehtoon.
- Summa on kaikille autoille sama, joten se ei muuta autojen järjestystä. Ehdotus: yksi vapaaehtoinen kenttä Muut kulut -kohtaan, oletus 0 €,
  ja esimerkkihintoja kaupunkien omilta sivuilta.

#### 5.6 Luettelon puutteet · koko S–M · uusi 20.12.2026
- ✅ Dieselhybridit lasketaan dieselillä (versio 1.45, ks. arkisto).
- ✅ Samannimisen hybridin harvinaisempi polttoaine on luettelossa, kun autoja on vähintään 30 (versio 1.46, ks. arkisto). Puuttumaan jäi vain Peugeot 3008
  HYbrid4 -diesel 2012–2016 (66 autoa, liian vähän vuotta kohti NEDC-lukuun) ja yhdeksän mallia, joissa autoja on alle 30.
- ✅ Vanhat jakolinkit avaavat oikeat autot, ja uudet linkit eivät riipu luettelon järjestyksestä (versio 1.47, ks. arkisto).
- ✅ Kaikilla hybrideillä on nyt oma tai saman mallin hinta-arvio (versiot 1.47 ja 1.48, ks. arkisto). Listahinnat (`data/list_prices.json`) tarkistetaan käsin kerran vuodessa.
- ✅ Ennen vuotta 2008 loppuneet mallit, kuten Nissan Almera, ovat luettelossa vuodesta 2001 alkaen (versio 1.48, ks. arkisto). Sitä vanhemmilta puuttuu CO₂-lukema.
- ✅ Moottorin voi valita malleissa, joissa sillä on selvästi väliä kulutukseen (versio 1.51, ks. arkisto).

#### 3.1 Epävarmuus: suuret korjaukset · koko M · osin tehty, vaatii lähteen
- Tehty: jälleenmyyntiarvon vaihteluväli ja kääntöpisteet, joissa kaikkien autojen arvonalenema muuttuu yhtä paljon.
- Puuttuu: yksi iso korjaus (avointa lähdettä hinnoille ja todennäköisyyksille ei löytynyt) ja vapaaehtoinen kenttä nykyisen auton
  odotettavissa oleville korjauksille (suunniteltiin kohdassa 2.1, jäi tekemättä).

#### 3.2 Talvi, ajotapa ja asuinpaikan ilmasto kulutukseen · koko M · vaatii lähteen
Yhdistetty 19.12.2026 entiseen kohtaan 8.2.
- Talvi vaikuttaa nyt vain toimintasäteeseen (NAF El Prix). Autokalkulaattorissa on ajotapa ±10 % ja lämpötilakorjaus kartalta.
- Toteutetaan vain, jos lähde antaa vuositason vaikutuksen. Lähde-ehdokkaat: NAF, VTT, Geotab, Traficom ja Motiva.
- Haku 19.12.2026: mitattua koko vuoden kulutusta Suomesta tai Pohjoismaista ei löytynyt. Lähin on norjalainen tutkimus (Battery Electric
  Vehicle Fast Charging – Evidence from the Norwegian Market, 2020): talvella noin 25 % yli WLTP:n, mutta luku on käyttäjien arvio.
- Laskurin kerroin 1,20 kattaa jo osan talvesta, joten lisäys voisi laskea saman asian kahdesti.
- Lataushybridi käynnistää talvella moottorin lämmitystä varten: sähköajon osuus talvella on oma avoin kysymyksensä (palaute 18.12.2026).

#### 7.5 Vakuutus kuljettajan iän ja bonuksen mukaan · koko M · osa tehty, bonuksille vaatii lähteen
- Oletukset ovat 57–59-vuotiaalle täysillä bonuksilla (Taloustaito). Nuori kuljettaja maksaa enemmän.
- Tehty 27.12.2026 (1.53): esimerkkihinnat sivulla (`data/insurance_examples.json`): Taloustaito 24.9.2026, Moottori 27.11.2024 (50-vuotias,
  bonukset 64–70 %, kaikki lisäturvat: lähes kaksi kertaa oletus) ja Yle 21.10.2024 (uusi Corolla: 20-vuotias keskimäärin 1 433, 30-vuotias 801 ja
  40-vuotias 780 €/v). Ne ovat vain tiedoksi, laskenta ei muuttunut.
- Vielä avoinna: valinta, joka muuttaa oletusta iän tai bonuksen mukaan. Ylen luvut ovat yhdestä autosta. Bonuksille tarvitaan vertailu, jossa
  sama auto on hinnoiteltu eri bonuksilla, tai yhtiöiden julkiset bonusasteikot.

#### 8.3 Sähkön päästöt tulevaisuudessa · koko M · vaatii lähteen
- Laskuri käyttää nykyistä 42 g/kWh koko omistusajan. Autokalkulaattorissa päästöt laskevat vuosittain valitun skenaarion mukaan.
- Lähde-ehdokkaat: Fingrid, Energiateollisuus, Tilastokeskus, Ilmastopaneeli. Pessimistinen oletus "ei kehitystä", skenaariot näkyviin.
- Ero Autokalkulaattorin lukuun on jo selitetty perusteluissa.

### Uudet kysymykset (vaiheet 6 ja 9)

#### 6.3 Kahden auton taloudet · koko L · idea (FB-palaute 17.12.2026)
- Laskuri vertaa autoja toistensa vaihtoehtoina, ei kotitalouden autoja yhdessä. Kysymykset, joihin vastattaisiin:
  1. **Kaksi autoa vai yksi:** esim. pieni sähköauto arkeen ja bensa- tai dieselauto pitkille matkoille ja vetämiseen vs. yksi isompi auto (tai yksi auto
     ja vuokra-auto, ks. 6.2).
  2. **Ajon jako:** kumpaa kannattaa ajaa enemmän, ja mitä toinen maksaa seisoessaan (vero, vakuutus, arvonalenema).
  3. **Kumpi vaihdetaan ensin.**
- Toteutus: "Kotitalous"-näkymä, jossa 2–3 autoa omistetaan yhtä aikaa ja kullakin on oma ajomäärä; verrataan yhdistelmiä A ja B. calc()
  toimii jo autokohtaisella ajomäärällä, joten työ on käyttöliittymässä, tallennuksessa ja jakolinkeissä.
- Taustaksi: Tilastokeskus tai Traficom kotitalouksien autojen määrästä ja kakkosauton ajosta.
- Päätettävää: oma näkymä vai lisävalinta nykyiseen vertailuun; montako yhdistelmää; tuleeko vuokra-auto mukaan.

#### 9.1 Mallin takaisinkutsut auton kortille · koko M · odottaa Traficomin käyttölupaa
- Vain tietona, ei kustannuksiin: kutsujen määrä, yleisimmät vian luokat ja muistutus tarkistaa avoimet kutsut.
- Omistaja kysyy luvan (viestiluonnos 17.12.2026). [Selvitys](docs/selvitykset.md#takaisinkutsut-91).

## Vaihe 10 – Kaasuautot (omistaja 17.12.2026: myöhemmin)

#### 10.1 Biokaasu ja maakaasu käyttövoimaksi · koko M–L · vaatii lähteet
- Kaasuautoja on 16 370 (0,6 % henkilöautoista), ja uusia ei juuri enää myydä. Hyöty olisi käytettyjen vertailussa: 15 yleisintä mallia
  kattaa 88 %.
- Puuttuu: kaasun hinta ja sen historia, kulutus kg/100 km, käyttövoimaveron kaasuporras, biokaasun ja maakaasun päästöt.
  [Selvitys](docs/selvitykset.md#kaasuautot-10).

## Vaihe 11 – Pakettiautot (omistaja 18.12.2026)

#### 11.1 Pakettiautojen vertailu · koko L · odottaa EEA:n dataa
Koko selvitys lähteineen: [docs/selvitykset.md](docs/selvitykset.md#pakettiautot-11).

| Tieto | Tila 19.12.2026 |
|---|---|
| Malliluettelo (Traficom, 337 000 pakettiautoa) | ✅ data on samassa tiedostossa kuin henkilöautot |
| Ajoneuvovero, käyttövoimavero (0,9 c/pv alkavalta 100 kg:lta), autovero | ✅ selvitetty; auki, onko autoveron alennustaulukoita muutettu 2020 jälkeen |
| Arvonalenema (Verohallinto) | ✅ alustava käyrä, `tools/van_depreciation.py`; lisää vuoden 2024 tiedosto |
| Renkaat | ✅ kerroin 1,34 henkilöautoon verrattuna |
| Virallinen ja todellinen kulutus | ⏳ EEA:n palvelu katkolla; varalla komission ero 16,5 % dieselille |
| Vakuutus | ⏳ ei riippumatonta vertailua; omistajan tarjoukset tai merkitty oletus |

- Ensimmäinen versio kotitalouden näkökulmasta (hinnat sis. alv), yrittäjälle kohdassa 12.3.
- **Seurattavat lait** (ajastettu lakiseuranta): HE 173/2026 keventää perusveroa 1.1.2028 alkaen lähinnä yli 10 vuotta vanhoille
  polttomoottoriautoille; HE 342/2026 on kokonaan uusi ajoneuvoverolaki 1.1.2028 alkaen, eivätkä perusveron tasot sen mukaan muutu. Kun lait on
  hyväksytty, päivitetään `tools/vehicle_tax.py` ja lakiviitteet, myös henkilöautoille.

## Vaihe 12 – Yritysosio (omistaja 18.12.2026: avoimesti, lisenssi pysyy AGPL:nä)

Toiminimi (12.1), osakeyhtiö ja autoetu (12.2) ja palkansaajan työsuhdeauto on tehty. Verohallinnon päätökset, joihin luvut perustuvat, ovat
[arkistossa](docs/roadmap-arkisto.md) ja ylläpitokalenterissa.

#### 12.3 Pakettiautot yritysosioon · koko M · odottaa kohtaa 11.1
- Arvonlisäveron vähennys käytön mukaan ja alempi käyttövoimavero; yrittäjälle suurin hyöty.

#### 12.4 Yritysosion puutteet · koko M
- Toiminimi: todelliset kulut, kun työajoa on enintään puolet (ohjeen 5.5.4); poistojen ajoitus (25 %); arvonlisävero yksinomaisessa käytössä.
- Osakeyhtiö: yrittäjän käyttöetu, poistojen ajoitus, hinnat uutena maahantuojien listoilta (nyt arvio mallin arvosta).
- Yritysleasing ilman arvonlisäveroa.

## Täydennyksiä tehtyihin kohtiin

Tehdään, jos käyttäjät kysyvät tai lähde löytyy.

| Kohta | Mitä puuttuu |
|---|---|
| 3.1.1 Historia ja tulevaisuus | Menneiden vuosien ajoneuvoverot (nyt nykyinen taso) |
| 6.1 Hae edullisin | Suodatin korimallin tai tavaratilan mukaan: rekisterin korimalli on epäyhtenäinen eikä tavaratilaa ole (pituus on käytössä, versio 1.50) |
| 6.2 Ilman omaa autoa | Vuokra- ja yhteiskäyttöauton hinnat, usean vyöhykkeen liput, tavallinen pyörä ja kuormapyörä, kaupunkipyörät, kimppakyyti, kotiinkuljetus, pitkän matkan bussit, perheen koko, matkojen pituusjakauma ([selvitys](docs/selvitykset.md#ilman-omaa-autoa-62-ja-621)) |
| 6.4 Toimintasädehaku | Ennen 2020 rekisteröidyt sähköautot (EEA 2018–2019 tai Yhdysvaltain EPA, molemmat katkolla); oma raja lataushybridin sähköajolle |
| 7.4 Renkaanvaihdot | Rengashotellin hinta useammasta kuin yhdestä lähteestä |
| 8.5 Yksityisleasing | Audi, Kia, Hyundai, BMW, Mercedes, Tesla, OP, Secto; ajamattomien kilometrien hyvitys, palautusvauriot, ennenaikainen päättäminen; mukaan hakuun, jos avointa tarjousdataa löytyy |

## Tehdyt

Alkuperäiset tekstit [arkistossa](docs/roadmap-arkisto.md). Muutokset versiosta 1.05 alkaen näkyvät sivun kohdassa "Mitä uutta?".

| Kohta | Versio |
|---|---|
| 1.1 Laskennan testisarja | 0.65 |
| 1.2 Pienet rehellisyyskorjaukset, kevythybridien ja noin 180 mallin kaupunkikertoimet | 0.66 |
| 2.1 Autonvaihtolaskuri, raha | 0.67 |
| 2.2 Autonvaihtolaskuri, päästöt | 0.70 |
| 3.1 Jälleenmyyntiarvon vaihteluväli (muu osa auki) | 0.69 |
| 3.1.1 Historia ja tulevaisuus | 1.33 |
| 4.1 Palautekanava | 0.73 |
| 4.3 Hakukonenäkyvyys | 0.68 |
| 4.4 Ulkoasukatselmus | 0.75 |
| 4.5 Nimetön käyttömäärä | 1.14 |
| 4.6 Mitä uutta -lista | 1.17 |
| 5 Akun koko malleittain, renkaat ja muut kulut lähteistä, kokonaismassa rekisteristä | 0.74, 0.77, 1.35 |
| 5.5 Mallien vuodet ja ajomäärät käyttöönottopäivästä | 1.44 |
| 5.6 (osa) Dieselhybridit dieselillä | 1.45 |
| 5.6 (osa) Samannimisten hybridien molemmat polttoaineet | 1.46 |
| 5.6 (osa) Hybridien karkeat hinnat ja vanhat jakolinkit | 1.47 |
| 5.6 (osa) Listahinnat ja ennen vuotta 2008 loppuneet mallit | 1.48 |
| 5.6 (osa) Moottorin valinta | 1.51 |
| Lataushybridin omat kulutukset ja esimerkit oman auton mukaan | 1.52 |
| 6.1 Hae edullisin | 0.86 |
| 6.2 ja 6.2.1 Ilman omaa autoa, joukkoliikenne ja ehdotus | 0.89, 1.34 |
| 6.4 Haku toimintasäteen mukaan | 1.22 |
| 7.1 Kilometrikorvaus | 1.05 |
| 7.2 Julkinen lataus | 1.35 |
| 7.3 Kuukausi-, vuosi- ja km-näkymä | 1.05 |
| 7.4 Renkaanvaihdot | 1.35 |
| 8.1 Kulut ja päästöt omistusajan mukaan | 1.01, 1.03 |
| 8.2 Ajotapa ja ilmasto | yhdistetty kohtaan 3.2 |
| 8.4 Jokaiselle autolle oma omistusaika | 1.26 |
| 8.5 Yksityisleasing ja vaihtoehdot | 1.27, 1.28 |
| 12.1 Toiminimi | 1.29 |
| 12.2 Osakeyhtiö ja autoetu, palkansaajan työsuhdeauto | 1.30, 1.31 |

## Ylläpitokalenteri

**Ajastettu 18.12.2026** (omistajan toive). Clauden ajastukset omistajan koneella tarkistavat ja raportoivat, mutta eivät muuta mitään:
tammikuun tarkistus 10.1. (verot, autoetu, leasing, verotusarvot), lokakuun tarkistus 5.10. (renkaat ja uudet kaupat, vakuutukset, EEA, korot,
kotilaturi, talvitestit) ja lakiseuranta 15.2., 15.5., 15.8. ja 15.11. Varmistuksena GitHub avaa muistutuksen 12.1. ja 7.10.
(`.github/workflows/yearly-reminder.yml`), vaikka kone olisi kiinni. Tammikuun ja lokakuun tarkistus kattaa kaikki alla olevan taulukon sen ajan rivit. Luvut päivitetään laskuriin vasta omistajan hyväksyttyä ne.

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
| Kerran vuodessa | Vakuutusvertailut (oletus ja `data/insurance_examples.json`), maahantuojien hinnastot, Suomen Pankin korot | Käsin, lähdelinkit päivitetään |
| Kerran vuodessa, syksy | Julkisen latauksen osuus ja hinta; renkaanvaihdon hinta | Traficomin markkinakatsaus (`pubShare`, `pPub`), Vianorin hinnat (`SWAP`) |
| Rekisterin päivittyessä | Mallien kokonaismassat | `tools/car_mass.py <rekisteri.csv>` |
| Kerran vuodessa, tammikuu | Joukkoliikenteen liput, junan hinta ja sähköpyörä | `data/transit.json` käsin: liikennöitsijöiden hinnastot, VR:n tilinpäätös, Traficomin rataliikenne |
| Lain muuttuessa | Ajoneuvoverotaulukot | `tools/vehicle_tax.py` |
