import type { ComponentType } from 'react';
import {
  CalendarCheck,
  ChefHat,
  GraduationCap,
  MessageCircle,
  NotebookText,
  Sprout,
  Wallet,
  type LucideIcon,
} from 'lucide-react';
import Chat from './components/Chat';
import CompletionLog from './components/CompletionLog';
import Credentials from './components/Credentials';
import Dashboard from './components/Dashboard';
import FinanceAssets from './components/FinanceAssets';
import FinanceCash from './components/FinanceCash';
import FinanceOverviewPane from './components/FinanceOverviewPane';
import LearningPaths from './components/LearningPaths';
import Notes from './components/Notes';
import Plants from './components/Plants';
import RecipeHistory from './components/RecipeHistory';
import RecipeSearch from './components/RecipeSearch';
import RecipeWeekly from './components/RecipeWeekly';
import Recurrences from './components/Recurrences';
import { HUES } from './hues';

export interface ViewProps {
  onUnauthorized: () => void;
}

export interface Section {
  /** The first part of the URL. */
  id: string;
  label: string;
  icon: LucideIcon;
  hue: string;
  /** The first is where the section opens. One view means no switcher. */
  views: { id: string; label: string; component: ComponentType<ViewProps> }[];
}

/**
 * The whole app, and the one place a new scope gets added: an entry here gives
 * it a button in the rail, its URLs, its colour and its switcher.
 *
 * On a phone the first four are in the bottom bar and the rest are under More.
 * Keep `views` to three or so. Past that, it wants a list and a detail (see
 * ui/Split) rather than another view.
 */
export const SECTIONS: Section[] = [
  {
    id: 'today',
    label: 'Today',
    icon: CalendarCheck,
    hue: HUES.today,
    views: [
      { id: 'board', label: 'Board', component: Dashboard },
      { id: 'recurring', label: 'Recurring', component: Recurrences },
      { id: 'log', label: 'Log', component: CompletionLog },
    ],
  },
  {
    id: 'recipes',
    label: 'Recipes',
    icon: ChefHat,
    hue: HUES.cooking,
    views: [
      { id: 'week', label: 'This week', component: RecipeWeekly },
      { id: 'find', label: 'Find a dish', component: RecipeSearch },
      { id: 'library', label: 'Library', component: RecipeHistory },
    ],
  },
  {
    id: 'plants',
    label: 'Plants',
    icon: Sprout,
    hue: HUES.plants,
    views: [{ id: 'all', label: 'All', component: Plants }],
  },
  {
    id: 'finance',
    label: 'Finance',
    icon: Wallet,
    hue: HUES.finance,
    views: [
      { id: 'overview', label: 'Overview', component: FinanceOverviewPane },
      { id: 'cash', label: 'In and out', component: FinanceCash },
      { id: 'assets', label: 'Own and owe', component: FinanceAssets },
    ],
  },
  {
    id: 'learning',
    label: 'Learning',
    icon: GraduationCap,
    hue: HUES.learning,
    views: [
      { id: 'paths', label: 'Paths', component: LearningPaths },
      { id: 'credentials', label: 'Credentials', component: Credentials },
    ],
  },
  {
    id: 'notes',
    label: 'Notes',
    icon: NotebookText,
    hue: HUES.notes,
    views: [{ id: 'all', label: 'All', component: Notes }],
  },
  {
    id: 'chat',
    label: 'Chat',
    icon: MessageCircle,
    hue: HUES.chat,
    views: [{ id: 'all', label: 'All', component: Chat }],
  },
];
