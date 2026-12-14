import React from 'react';
import { Link } from 'react-router-dom';
import {
  Award,
  Baby,
  Bot,
  Brain,
  Car,
  Cherry,
  Coffee,
  Compass,
  Crown,
  Drama,
  Eye,
  Fingerprint,
  Flame,
  Flower2,
  Gamepad2,
  Ghost,
  Glasses,
  Hand,
  Heart,
  Hourglass,
  Landmark,
  Laugh,
  Music,
  Rocket,
  School,
  Shield,
  Skull,
  Sparkles,
  Swords,
  Target,
  Tent,
  Trophy,
  Users,
  UtensilsCrossed,
  Wand,
  WandSparkles,
  Zap,
} from 'lucide-react';

const hashHue = (str) => [...str].reduce((acc, ch) => (acc * 31 + ch.charCodeAt(0)) % 360, 7);

const GENRE_ICONS = [
  [/action/, Swords],
  [/adventure/, Compass],
  [/comedy|parody/, Laugh],
  [/drama/, Drama],
  [/fantasy|isekai/, WandSparkles],
  [/horror/, Ghost],
  [/demon|vampire/, Skull],
  [/mecha|robot/, Bot],
  [/music|idol/, Music],
  [/mystery|detective|police/, Fingerprint],
  [/psycholog|dementia/, Brain],
  [/romance|love|josei/, Heart],
  [/sci|space/, Rocket],
  [/slice|iyashikei/, Coffee],
  [/sport/, Trophy],
  [/supernatural/, Eye],
  [/super power/, Zap],
  [/thriller|suspense/, Hourglass],
  [/magic|mahou/, Wand],
  [/shoujo|shojo/, Flower2],
  [/shounen|shonen/, Flame],
  [/seinen/, Glasses],
  [/historic/, Landmark],
  [/samurai|martial/, Hand],
  [/military/, Shield],
  [/school/, School],
  [/game/, Gamepad2],
  [/harem/, Users],
  [/kids|child/, Baby],
  [/car|racing/, Car],
  [/gourmet|food/, UtensilsCrossed],
  [/award/, Award],
  [/ecchi/, Cherry],
  [/royal|kingdom/, Crown],
  [/strategy/, Target],
  [/survival/, Tent],
];

const formatGenre = (str) =>
  /^sci-?fi$/i.test(str)
    ? 'Sci-Fi'
    : str
        .replace(/-/g, ' ')
        .replace(/\b\w+/g, (w, i) => (i > 0 && /^(of|and|the)$/i.test(w) ? w.toLowerCase() : w[0].toUpperCase() + w.slice(1)));

const pickGenreIcon = (name) => {
  const hit = GENRE_ICONS.find(([re]) => re.test(name.toLowerCase()));
  return hit ? hit[1] : Sparkles;
};

export function GenreTiles({ genres }) {
  return (
    <div className="tiles">
      {genres.map((genre) => {
        const Icon = pickGenreIcon(genre);
        return (
          <Link
            key={genre}
            to={`/genre/${genre.toLowerCase().replace(/\s+/g, '-')}`}
            className="tile genre-tile"
            style={{ '--h': hashHue(genre) }}
          >
            <Icon className="genre-glyph" strokeWidth={1.5} aria-hidden="true" />
            <span className="relative">{formatGenre(genre)}</span>
          </Link>
        );
      })}
    </div>
  );
}
