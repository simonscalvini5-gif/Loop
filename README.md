# LOOP · Site vitrine

Site vitrine de LOOP : des ERP personnalisés pour les PME, en abonnement, à la place des fichiers Excel et des logiciels inadaptés.

Le site est fait en **HTML, CSS et un peu de JavaScript**. Il n'y a aucun outil à installer, aucune étape de compilation et aucune dépendance.

---

## 1. Ce que contient le dossier

```
index.html               Page d'accueil (toutes les sections)
mentions-legales.html    Mentions légales
confidentialite.html     Politique de confidentialité (RGPD)
cgv.html                 Conditions générales de vente (plan à compléter)
404.html                 Page « introuvable »

assets/css/style.css     Toute la mise en forme. Les couleurs, tailles et espacements
                         sont réglés dans les variables en haut du fichier
assets/js/intro.js       Choisit si l'animation d'ouverture est jouée (une fois par visite)
assets/js/main.js        Menu mobile, animations, défilement fluide, fenêtre de devis
assets/js/vendor/        Lenis (défilement fluide, licence MIT)
assets/fonts/            Police Inter, hébergée sur le site (pas d'appel à Google)
assets/img/logo/         Logos LOOP (SVG) et favicon
assets/img/              Icônes de l'application et image de partage (og-image.png)

favicon.ico, apple-touch-icon.png, site.webmanifest   Icônes du navigateur et du téléphone
sitemap.xml, robots.txt  Référencement Google
netlify.toml             Réglages Netlify (sécurité, cache)
```

---

## 2. Informations à compléter avant la mise en ligne

Les repères entre crochets sont à remplacer **dans tous les fichiers**. Le plus simple : ouvrez le dossier dans [VS Code](https://code.visualstudio.com/) (gratuit), faites **Ctrl + Maj + H** (Cmd + Maj + H sur Mac), saisissez le repère, puis la valeur, et cliquez sur « Remplacer tout ».

Déjà renseignés : email (`simon.scalvini@erp-loop.fr`), téléphone, zone (toute la France), nom, résiliation sans engagement, domaine (`loop.fr`).

Restent à compléter :

| Repère | Exemple | Où |
| --- | --- | --- |
| `[SIRET À COMPLÉTER]` | 14 chiffres | mentions légales |

Pour changer le nom de domaine plus tard, remplacez `erp-loop.fr` dans les balises `<head>` des pages, `sitemap.xml` et `robots.txt`.

Sur les pages légales, les repères sont surlignés en pointillés : ils disparaissent dès que vous les remplacez par le texte (enlevez aussi la balise `<span class="todo">` autour).

### Points à vérifier vous-même

Ces phrases vous engagent auprès de vos clients. Gardez-les seulement si elles sont vraies :

- FAQ et CGV : données stockées chez **Supabase sur des serveurs en Europe** (choisissez bien une région européenne, par ex. Paris ou Francfort, à la création de chaque projet Supabase), « sauvegardes chaque jour » (vérifiez que votre offre Supabase les inclut), « récupérer vos données dans un fichier Excel », « quelques semaines de mise en place ».
- Pied de page et fenêtre de devis : « Nous vous répondons sous 48 heures ouvrées ».
- Mentions légales : l'adresse de Netlify (vérifiez-la sur netlify.com au moment de la mise en ligne).
- Confidentialité : les garanties de transfert hors UE de FormSubmit et Netlify (voir leurs pages « DPA »).
- CGV : la page contient uniquement un plan. Faites rédiger ou relire le texte final par un professionnel.

---

## 3. Formulaire de devis (FormSubmit)

Tous les boutons « Demander un devis » ouvrent une fenêtre avec un formulaire. Le site n'a pas de serveur : c'est le service gratuit [FormSubmit](https://formsubmit.co) qui transmet chaque demande par email à **simon.scalvini@erp-loop.fr**, sans compte à créer.

**Activation (une seule fois) :** après la mise en ligne, envoyez une demande de test depuis le site. FormSubmit envoie alors un email « Action Required: Activate FormSubmit » à simon.scalvini@erp-loop.fr : cliquez sur **Activate Form**. Les demandes suivantes arrivent directement dans votre boîte (pensez à vérifier les indésirables la première fois).

**Masquer l'adresse (conseillé) :** l'email d'activation contient aussi un code aléatoire. Remplacez `simon.scalvini@erp-loop.fr` par ce code dans l'attribut `action="https://formsubmit.co/..."` de chaque page HTML : votre adresse n'apparaîtra plus dans le code du formulaire.

**Changer d'adresse de réception :** remplacez l'adresse dans ce même attribut `action`, sur chaque page HTML, puis refaites l'activation.

Sans JavaScript, les boutons « Demander un devis » ouvrent simplement un email.

## 4. Voir le site sur votre ordinateur

**Le plus simple :** double-cliquez sur `index.html`. Le site s'ouvre dans votre navigateur.

**Pour un rendu identique à la mise en ligne** (recommandé avant de publier), lancez un petit serveur local depuis le dossier du site :

```bash
python3 -m http.server 8000
```

Puis ouvrez <http://localhost:8000> dans votre navigateur. Pour arrêter : **Ctrl + C**.

Pour revoir l'animation d'ouverture, fermez l'onglet et rouvrez le site (elle n'est jouée qu'une fois par visite).

### Démos téléchargeables

Chaque démo a un bouton **Télécharger** : le client reçoit un seul fichier HTML qu'il ouvre sur son ordinateur ou son téléphone, même sans internet, et il clique où il veut (pas de visite guidée). Ces fichiers sont dans `demo/telecharger/`.

**Après chaque modification d'une démo**, refabriquez-les :

```bash
node tools/build-demos.mjs
```

Astuce : ajoutez `?libre` à l'adresse d'une démo en ligne (ex. `/demo/btp/?libre`) pour l'essayer en mode libre.

---

## 5. Mettre le site en ligne gratuitement (GitHub + Netlify)

### Étape 1 · Mettre le code sur GitHub

Le code est déjà dans le dépôt GitHub `Loop`. Après chaque modification :

```bash
git add .
```

```bash
git commit -m "Mise à jour des coordonnées"
```

```bash
git push
```

Sans ligne de commande, vous pouvez aussi utiliser [GitHub Desktop](https://desktop.github.com/), ou modifier un fichier directement sur github.com (icône crayon).

### Étape 2 · Brancher Netlify

1. Créez un compte sur [netlify.com](https://www.netlify.com) avec « Sign up with GitHub ».
2. **Add new site → Import an existing project → GitHub**, puis choisissez le dépôt `Loop`.
3. Laissez **Build command** vide et **Publish directory** sur `.` (le fichier `netlify.toml` le fait déjà).
4. Cliquez sur **Deploy**. En une minute, le site est en ligne sur une adresse du type `loop-xxxx.netlify.app`.

Ensuite, **chaque `git push` met le site à jour automatiquement.**

### Étape 3 · Votre nom de domaine

1. Achetez un nom de domaine (OVH, Gandi, etc., environ 10 € par an).
2. Dans Netlify : **Domain management → Add a domain**, puis suivez les instructions pour pointer le domaine vers Netlify.
3. Le certificat HTTPS (cadenas) est activé automatiquement.
4. Remplacez `[DOMAINE]` dans les fichiers (voir section 2), puis faites un `git push`.

### Étape 4 · Google

Créez un compte [Google Search Console](https://search.google.com/search-console), ajoutez votre domaine et envoyez l'adresse `https://votre-domaine/sitemap.xml`.

> **Vercel** fonctionne aussi (Add New Project → dépôt `Loop` → Deploy, sans réglage). Attention : son offre gratuite est réservée à un usage non commercial, et il faudra alors remplacer Netlify par Vercel dans les mentions légales.

---

## 6. Modifier le site

| Je veux… | Où |
| --- | --- |
| Changer un texte | `index.html` : chaque section est signalée par un grand commentaire (`1. ACCUEIL`, `2. LA SOLUTION`…) |
| Changer une couleur de gris, une taille de titre, un espacement | Variables en haut de `assets/css/style.css` (partie 2) ; `--c-deep` est le noir profond |
| Modifier le menu ou le pied de page | Ils sont présents dans **chaque page HTML** : faites la modification dans les 4 fichiers |
| Changer les phrases de « Ce que fait LOOP » | Bloc `HISTOIRE` dans `index.html` (5 phrases ; le compteur « / 05 » est juste en dessous) |
| Ajouter une question à la FAQ | Copiez un bloc `<details class="faq-item">…</details>` dans `index.html` |
| Désactiver l'animation d'ouverture | Supprimez le bloc `<div class="intro">…</div>` dans `index.html` |
| Accélérer ou ralentir les animations | Durées dans `style.css` (parties 7 et 19) |

---

## 7. Choix techniques

- **Noir, blanc et gris uniquement.** Les contrastes de texte respectent les recommandations d'accessibilité (WCAG AA).
- **Animations** : logo qui se dessine à l'ouverture, logo de l'en-tête qui se redessine au survol, section « Ce que fait LOOP » où le logo se trace pendant le défilement, titres qui apparaissent mot par mot, bandeau noir qui s'élargit, section « Notre solution » bloquée à l'écran pendant que les cartes arrivent de la gauche, du dessous et de la droite, cartes qui passent en noir au survol, grand logo animé en bas de page. Elles sont **toutes désactivées** si le visiteur l'a demandé dans les réglages de son téléphone ou ordinateur (« réduire les animations »).
- **Sans JavaScript**, tout le contenu reste visible.
- **Défilement fluide** grâce à Lenis (hébergé sur le site, licence MIT).
- **Police Inter hébergée sur le site** : plus rapide, et aucune donnée de visiteur n'est envoyée à Google (pas de bandeau cookies nécessaire).
- **Aucun cookie**, aucun outil de suivi. Les demandes de devis passent par une fenêtre avec formulaire (FormSubmit).
- **Accessibilité** : balises sémantiques, lien « Aller au contenu », navigation au clavier, textes alternatifs.
- **SEO** : titre et description par page, Open Graph (aperçu lors d'un partage), données structurées, sitemap.
