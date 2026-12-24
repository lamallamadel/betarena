# BetArena

BetArena est une application de pronostics de foot entre amis, sans argent réel. Botola Pro et grands championnats européens, en français et en arabe, d'abord sur téléphone.

Ce système décrit deux choses, à ne pas confondre :

- **Dans l'app** : les composants et les valeurs du code actuel (24 décembre 2026, avec le nouveau Fantazia).
- **Proposé** : `Button`, puis `MatchPick` et `ScorePicker` pour la version entreprise. Ils ne sont pas dans l'app.

## Les règles

1. **Une action par écran, toujours visible.** Le bouton principal ne passe jamais sous la barre de navigation : comme dans `BetPanel`, le placer dans un bloc `sticky bottom-[var(--bar-bottom)]`.
2. **`accent` sert à agir et à montrer mon choix.** Pas pour une date, un filtre ou un onglet : ceux-là prennent le trait `ink` de `TabStrip`.
3. **D'abord les matchs à pronostiquer.** Sur téléphone, le premier choix possible apparaît dans la moitié haute de l'écran.
4. **La ligue avant les jeux.** Ma place dans ma ligue est visible sur l'accueil. Fantazia reste toujours dans la navigation, même sans journée ouverte.
5. **L'écart se compte avec le joueur juste devant.** « À 3 points de Mehdi », jamais « à 9 points de la tête ».

## Les mots

Tutoiement, phrases courtes, une idée par ligne. Écrire ce que la personne peut faire : « Tu peux tout changer jusqu'au coup d'envoi. »

| À écrire | À éviter |
|---|---|
| Pronostic, choix | Pari |
| Pièces (app publique), points (version entreprise) | Coins, argent, euros |
| Raja CA, Nul, Wydad AC | 1, N, 2 |
| Valider : Raja CA | Parier, Miser |

Dans l'app publique, on mise des **pièces** virtuelles, sans argent réel. **Dans une version entreprise, ne montrer que des points :** ni mise, ni gain, ni cote.

## L'apparence

- **Blocs pleine largeur, angles droits, filets de 1 px `line`.** Pas de cartes arrondies flottantes, pas de dégradé hors photo ; une ombre seulement sur les panneaux flottants.
- **Couleurs par rôle** (`app`, `surface`, `ink`, `accent`…). Ne pas utiliser les classes `slate-*` ou `emerald-*` : elles viennent de l'ancien style et ne restent que dans l'administration et du code ancien.
- **Deux thèmes.** Sombre par défaut, clair avec `data-theme="light"`. Les photos et le bandeau de jeu restent sombres dans les deux.
- **Barlow Condensed** pour les titres, chiffres et boutons ; **Barlow** pour le texte. En arabe, Changa et Cairo. Aucun texte sous 12 px, et 12 px seulement dans la navigation mobile.
- **Des photos de foot** dans les grands en-têtes (`PageHero`, `MatchHero`) : le derby de Casablanca pour la Botola, les ligues et l'accueil sans match ; le terrain de nuit ailleurs. L'auteur du derby (CC BY 2.0) est cité en pied de page.

### Rôle des couleurs

| Couleur | Usage |
|---|---|
| `app` | Fond de la page et des barres. |
| `surface` | Fond des blocs de contenu. |
| `surface-2` | Champs, boutons secondaires, ligne survolée. |
| `ink` | Texte principal. Aussi le trait de l’onglet choisi. |
| `muted` | Texte secondaire, sur app, surface ou surface-2. |
| `line` | Filets de 1 px entre les blocs. Décoratif : ne délimite jamais seul un champ. |
| `accent` | Action principale et choix du joueur. Rien d’autre dans un nouvel écran. Prend la couleur du client en version entreprise. |
| `on-accent` | Texte posé sur accent. |
| `highlight` | Ligne du joueur connecté dans un classement. |
| `live` | Match en direct, erreur, relégation. |
| `gold` | Pièces et récompenses du jeu grand public. À éviter en version entreprise. |

Trois couleurs restent écrites en dur : rouge du badge « En direct », vert du bandeau de jeu et pelouse. Les laisser aux composants qui les portent (`MatchHero`, `BannerHero`, `SoccerPitch`).

## Accessibilité

- Boutons d'au moins 48 px de haut, 44 px pour une icône seule.
- Une couleur ne porte jamais seule une information : ajouter un mot, une lettre ou un chiffre.
- Arabe de droite à gauche : classes logiques (`ps-`, `me-`, `start-`), noms d'équipes et de joueurs dans `<bdi>`.
- `prefers-reduced-motion` coupe les animations.

## Version entreprise

Poser la couleur du client sur `accent`, et son texte sur `on-accent`, dans un bloc parent :

```html
<div data-theme="light" style="--accent: #1f4fa3; --on-accent: #ffffff">…</div>
```

Vérifier un contraste d'au moins 4,5:1 entre les deux. Prévoir la place du logo client dans la barre du haut. L'app ne propose pas encore ce réglage.

## Construire avec les composants

- Ils sont dans `window.BetArena`, sans contexte à fournir. Les liens marchent seuls, ou dans le routeur de la page s'il existe.
- Le parent donne le fond et la couleur : `<div className="bg-surface text-ink">`.
- `ToastNotification` et `NotificationsOverlay` sont en position fixe : une seule fois par page.
- `components/bundle.css` contient seulement les classes Tailwind déjà utilisées par l'app et les propositions. Pour une valeur ponctuelle, utiliser `style`.

```tsx
const { SectionTitle, MatchRow, LeagueTable } = window.BetArena;

<div className="bg-surface text-ink">
  <SectionTitle>Qui va gagner ?</SectionTitle>
  <MatchRow match={match} hideScore={false} predictions={[]} />
  <SectionTitle>Les collègues</SectionTitle>
  <LeagueTable members={members} userId={userId} />
</div>
```
