# InstagramObjave

Projekat za **Igor Vida** (fudbalski trening, Bačka Topola): lokalni editor objava + sajt sa zakazivanjem.

## Struktura

| Folder | Namena |
|--------|--------|
| `editor/` | Studio za Instagram objave (radi lokalno) |
| `zakazivanje/` | Prezentacioni sajt + kalendar termina |

## Pokretanje

### Sajt zakazivanje (preporučeno)

```bash
cd zakazivanje
node server.js
```

Otvori `http://localhost:3780` ili dupli klik na `Otvori-zakazivanje.bat` u korenu projekta.

### Editor objava

Dupli klik na `Otvori-editor.bat` ili otvori `editor/index.html` u pregledaču.

## Konfiguracija

Sav tekst, termini i kontakt: [`zakazivanje/config.js`](zakazivanje/config.js).

- **Telefon / WhatsApp:** `contact` u configu  
- **Email:** `vida.igor34@gmail.com`  
- **Netlify / statički hosting:** u `config.js` postavite `submitMode: "formspree"` i `formspreeEndpoint` (bez Node servera)

Lokalno zakazivanje koristi `zakazivanje/server.js` i fajl `bookings.json` (kreira se automatski; šablon: `bookings.example.json`).

## Slike

`zakazivanje/images/` — hero, portret, trening.

## Deploy (Netlify)

- **Publish directory:** `zakazivanje`  
- Za live kalendar bez Node-a: Formspree u `config.js` ili Netlify Functions.