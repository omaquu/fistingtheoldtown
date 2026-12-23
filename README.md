# Pottukoira: Fisting the Old Town • Spuken kosto v2.0

Avaa HTML Chromessa tai Edgessä. Tarina on fiktiota. Neljän ruudun liikkuva sarjakuva soi yksinpelin ja paikallisen kaksinpelin alussa; sen voi katsoa myös päävalikosta. Enter tai napsautus ohittaa. Verkkohuone siirtyy suoraan peliin. Vanha versio ei liity uuteen huoneeseen.

## Ohjaus
P1 mustapunainen • P2 lippalakki ja selfiekeppi. Verkossa käytä aina ensimmäistä näppäintä, vaikka olisit P2.

| Toiminto | P1 / verkko | P2 paikallinen |
|---|---|---|
| Liike, väistö | WASD, vasen Shift | nuolet, oikea Shift |
| Hyppy, käytä | välilyönti, E | Enter, U |
| Perusisku / potkusarja | F / G | K / L |
| Vasen / oikea nyrkki | C / R | J / I |
| Vasen potku (sarjan alku) / oikea | G / V | L / pilkku (tai numpad 3) |
| Alakoukku / kierrepotku | T / Y | O / P |
| Takavolttipotku / pääsyöksy | Q / X | M / N |
| Spuke, kun mittari on täysi | B | H |
| Erikoisisku, lekalla Whirlwind | F + G | K + L |

Vaihda hyökkäystä iskun palautuessa. Ketjut C R T, C V Q, V Y X ja C C Y palkitsevat lisävahingolla, pisteillä ja Spuke-mittarin latauksella. Käytä B:tä kun vihollisia on lähellä. Spuke hakee itse kohteet. Pelimaailman valkoinen kokaiinipussi on kuvitteellinen +25 HP -bonus; se ei kuvaa aineen todellisia vaikutuksia.

Katoilla kiipeä W:llä ja hyppää kohti seuraavaa reunaa. Putoaminen palauttaa tikkaiden luo. Pihalla lue numerojärjestys, aktivoi lyhdyt E:llä ja kulje portista. Mersun vieressä paina E, sitten D kiihdyttää, A jarruttaa ja W/S vaihtaa ajolinjaa. F soittaa torvea ja rikkoo hetken puomeja; matkustajakin voi käyttää sitä. Punainen kanisteri korjaa autoa. Muilla kaduilla autot ovat edelleen rikottavia.

Kävele alussa hiukan oikealle ja poimi leka (8 käyttökertaa). F / K moukaroi; F+G / K+L pyörittää lekaa kolme kierrosta. Voit liikkua pyörteen aikana. Odota erikoisiskun palautumista. Kadun ensimmäisen tappelun jälkeen kävele KUJA-merkille takakaistalle ja paina E / U. Voita bonusottelu ja palaa samalla painikkeella. Palkinto 2500 pistettä, terveyttä ja leka. Sivukujat ovat vapaaehtoisia. Riko autot, kiipeä hyppäämällä tynnyreille ja puulaatikoille.

Avaa dist/index.html Chromessa tai Edgessä. WebGL 2 ja näppäimistö. Alkuvideon voi ohittaa Enterillä tai napsauttamalla. Verkkopeli käyttää PeerJS Cloudia vain kun luot huoneen tai liityt siihen. Lähetä kuusikirjaiminen koodi yksityisesti toiselle pelaajalle, joka avaa saman pelin. Suora WebRTC-yhteys ei välttämättä toimi kaikissa palomuuri- tai NAT-ympäristöissä. Ei omaa välityspalvelinta. Vieras voi pysäyttää pelin; katketessa isäntä voi jatkaa paikallisena kaksinpelinä.

P1 / verkko: WASD, F isku, G potku, F+G erikoisisku, välilyönti hyppy, vasen Shift väistö. P2 paikallisesti: nuolet, K ja L, Enter ja oikea Shift tai 1, 2 ja 0 numeronäppäimistöltä. Esc tauko. P2 saa vihreän takin ja selfiekepin. Ajoita seuraava isku palautumisen puoliväliin tai väistä aktiivisen osan jälkeen. Voit myös pitää iskua pohjassa. Torju lentävä lautanen lyömällä. Lähesty autoa takakaistalla, hyppää kohti katon keskikohtaa ja potkaise alas uudesta hypystä. Esineiden rikkominen palauttaa elinvoimaa. Kun GO näkyy, jatka oikealle. Yksittäiset taistelut rajaavat kameran etenemistä. Virun portilta katulavalle ja ravintolan kautta suoraan lähetykseen. DJ Kaiku ja Linssi-Lasse ovat fiktiivisiä.

## Toteutus ja testit

Node 24, npm ci, npm run build. Aja npm test (simulaatio, Web Audio ja verkkoprotokolla). Chrome: node fightqa.mjs controls-test, node story-test.mjs, node wet-test.mjs, node browser-test.mjs offline-test, node campaign.mjs run-test, node pair.mjs, node pair.mjs cloud. Viimeinen käyttää julkista signalointia ja kahta saman koneen selainkontekstia. Vain QA-testit käyttävät ?qa-lippua tai loopback-palvelinta. Kampanjatesti ajaa 60 Hz:n pelisilmukkaa syötteillä nopeutettuna, ei ihmispelaajan ajanotto. Kaksi isoa kenttää, 10 osuutta; katu koostuu julkisivumoduuleista, erillisestä horisontista ja kivetyksestä. Ravintolassa on kolme eri taustaa. Kampanjaan ei vaadita verkkopalvelua tai ulkoisia tiedostoja.

Tekniikka: Three.js, ortografinen 2.5D, pikseliriveistä kootut matalat kolmiulotteiset hahmoverkot ja kuvitetut taustat. Erillinen peilikameran renderöinti liikkuville kohteille. Ulkona julkisivut peilataan kadulle ja torniosuus vierii nopeudella 0,24 kertaa kameran nopeus. Schlickin Fresnel-termi, cel-valo, valopisteet, sade, lätäkkärenkaat, CRT- ja VHS-asetukset. Hypercho Game Dev Dictionary / animation-canceling, hit-stop, cel-shading, planar-reflections, fresnel-effect, pixel-perfect-scaling. Selaimen näyttöala skaalataan kuvasuhteen mukaan.

Aineisto: art/box.png on käyttäjän oma kansitiedosto muuttamattomana, art/0.png käyttäjän hahmokuvasta ja art/1.png kannesta. Glory Whole Games -logo ja intro studion omasta arkistosta. Pelitausta- ja hahmoarkit GPT Image 2 käyttäjän referenssien pohjalta; art/fighters.png sisältää läpinäkyviksi käsitellyt peliruudut. Build lukee valmiita kuvia, joten generointipalvelua ei tarvita. Musiikki ja äänet: Web Audio, ohjelmallisesti tuotettu. PixelFX: https://patch.gg/patch/pixel-effects — Patch / Hugo Duprez, MIT; tarkka versio 5294518ce7c72e48b6100a744596e0acf57f2826. Katso vendor/pixelfx/LICENSE ja NOTICE.md. node special-test.mjs moves-test testaa pyörteen, lisäiskut, sivukujan ja efektit. Kolmannen osapuolen ilmoitukset sisällytetty HTML:ään: Three.js, PeerJS, Jersey 10. Tarkista materiaalien julkaisuoikeudet ennen julkista levitystä.
Uudet kuvitukset: käyttäjän hahmoreferenssien pohjalta GPT Image 2, käsitelty kuvapankeiksi. Ei tallennettua puhetta: omat synteettiset vokaalit ja rytmitys. Katumusiikki Wet Matches ja Kuuraketju; pomot Iron Teeth ja Punainen lamppu. Pelikuvakoosteen musiikki leikattu pelin musiikkiraidoista, ei reaaliaikainen pelimiksaus.
