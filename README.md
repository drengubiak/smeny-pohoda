# Smeny Pohoda

Rozpis smien pre tím Taxi Pohoda. Webová appka, ktorú si každý uloží na plochu telefónu.

**Kód je verejný, dáta nie.** Mená, smeny a voľná sú vo Firebase za prihlásením. V tomto repozitári nikdy nesmú byť skutočné mená, telefónne čísla ani heslá.

## Kto čo smie

| Práva | Čo môže |
|---|---|
| Šéf | Všetko a rozdáva práva; šéfov môže byť viac, sám sebe práva nezmení |
| Zástupca | Vidí a mení všetko okrem práv, šéfa neodoberie |
| Prehľad | Ako šofér, navyše vidí, kto kedy môže a kto má voľno |
| Šofér | Vidí rozpis, hlási svoje dni a dovolenku |

Práva stráži `firestore.rules` priamo v databáze, nielen vzhľad appky.

**Záznam činnosti** v Nastaveniach ukazuje šéfovi a zástupcovi, kto, čo a kedy zmenil. Drží sa 90 dní.

**Poznámky** môže pridať každý. Šéf a zástupca môžu napísať aj takú, ktorú vidia len oni, a mazať všetky, ostatní len svoje.

Šéf môže šoférovi zapnúť aj **Píše si nočné**. Takí šoféri si medzi sebou sami menia nočné smeny, iné nie.

## Prvé spustenie

1. Na [console.firebase.google.com](https://console.firebase.google.com) vytvor projekt (plán Spark, zadarmo, bez karty).
2. **Authentication → Sign-in method:** zapni **Email/Password**.
3. **Firestore Database:** vytvor databázu v Európe (`eur3`), v produkčnom režime.
4. **Firestore → Rules:** vlož obsah súboru `firestore.rules` a daj **Publish**.
5. **Nastavenia projektu → Vaše aplikácie → Web:** pridaj appku a skopíruj `firebaseConfig` do `config.js`.
6. Otvor appku. Ukáže „Prvé nastavenie“, kde vznikne účet šéfa. Dá sa to len raz a treba jednorazový kód; jeho SHA-256 odtlačok je v `firestore.rules`.
7. Šéf v časti Šoféri pridá ostatných. Prvé heslo je telefónne číslo, po prihlásení si ho každý musí zmeniť.

Kým je v `config.js` hodnota `null`, appka beží ako ukážka s vymyslenými menami.

## Súbory

- `app.js` obrazovky a ovládanie
- `lib.js` dátumy, typy smien a pravidlá
- `live.js` prihlásenie a databáza, `demo.js` ukážka bez databázy
- `verzia.txt` číslo verzie; pri každej zmene ho treba zvýšiť spolu s `VER` v `app.js`, podľa neho sa appka v telefónoch sama obnoví
- `style.css` vzhľad, tmavý aj svetlý; slovo „smeny“ pri logu je z písma Damion (SIL Open Font License 1.1)
- `vendor/firebase.js` Firebase SDK 13.5.1 zabalené cez esbuild
