import {
  IonToolbar,
  IonContent,
  IonPage,
  IonButtons,
  IonTitle,
  IonMenuButton,
  IonButton,
  IonIcon,
  IonSearchbar,
  IonRefresher,
  IonRefresherContent,
  IonToast,
  IonModal,
  IonHeader,
  IonRippleEffect,
  IonSegment,
  IonSegmentButton,
  IonLabel,
  getConfig,
} from '@ionic/react';
import { caretDown, checkmark, options, search } from 'ionicons/icons';
import React, { useState, useRef } from 'react';

import SessionList from '../components/SessionList';
import SessionListFilter from '../components/SessionListFilter';
import ShareSocialFab from '../components/ShareSocialFab';
import { connect } from '../data/connect';
import * as selectors from '../data/selectors';
import { setFavoritesOnly, setSearchText, setSelectedDate } from '../data/sessions/sessions.actions';
import type { Schedule } from '../models/Schedule';
import { GENERAL_FILTER } from '../models/Schedule';
import { dayParts, formatDayLong } from '../util/scheduleTime';
import './SchedulePage.scss';

// The Categories chip text, such as "Design" or "3 of 7 Categories", noting when General events are hidden too
const summarizeCategories = (allCategories: string[], shownCategories: string[], generalShown: boolean): string => {
  const label =
    shownCategories.length === 1
      ? shownCategories[0]
      : `${shownCategories.length} of ${allCategories.length} Categories`;
  if (generalShown) {
    return label;
  }
  return shownCategories.length === allCategories.length ? 'No General' : `${label}, No General`;
};

interface OwnProps {}

interface StateProps {
  days: Schedule[];
  selectedDate: string;
  schedule: Schedule;
  favoritesSchedule: Schedule;
  favoritesOnly: boolean;
  allCategories: string[];
  filteredCategories: string[];
  mode: 'ios' | 'md';
}

interface DispatchProps {
  setSearchText: typeof setSearchText;
  setFavoritesOnly: typeof setFavoritesOnly;
  setSelectedDate: typeof setSelectedDate;
}

type SchedulePageProps = OwnProps & StateProps & DispatchProps;

const SchedulePage: React.FC<SchedulePageProps> = ({
  days,
  selectedDate,
  favoritesSchedule,
  favoritesOnly,
  allCategories,
  filteredCategories,
  schedule,
  setSearchText,
  setFavoritesOnly,
  setSelectedDate,
  mode,
}) => {
  const [showSearchbar, setShowSearchbar] = useState<boolean>(false);
  const [showFilterModal, setShowFilterModal] = useState(false);
  const ionRefresherRef = useRef<HTMLIonRefresherElement>(null);
  const contentRef = useRef<HTMLIonContentElement>(null);
  const [showCompleteToast, setShowCompleteToast] = useState(false);

  const [pageElement, setPageElement] = useState<HTMLElement | null>(null);
  // The share button slides away while scrolling down so it does not cover the sessions
  const [fabHidden, setFabHidden] = useState(false);
  const lastScrollTop = useRef(0);

  const ios = mode === 'ios';

  const shownCategories = allCategories.filter((category) => filteredCategories.includes(category));
  const generalShown = filteredCategories.includes(GENERAL_FILTER);
  const categoriesFiltered = shownCategories.length < allCategories.length || !generalShown;
  const categorySummary = summarizeCategories(allCategories, shownCategories, generalShown);
  const filterSummary = [favoritesOnly && 'Favorites', categoriesFiltered && categorySummary]
    .filter(Boolean)
    .join(', ');

  const onScroll = async (scrollTop: number) => {
    const delta = scrollTop - lastScrollTop.current;
    // Ignore small movements so the button does not flicker
    if (Math.abs(delta) < 8) {
      return;
    }
    lastScrollTop.current = scrollTop;
    // At the end of the list there is room for the button below the last session, so it comes back
    const scrollElement = await contentRef.current?.getScrollElement();
    const atEnd = !!scrollElement && scrollElement.scrollHeight - scrollElement.clientHeight - scrollTop < 24;
    setFabHidden(delta > 0 && scrollTop > 56 && !atEnd);
  };

  const doRefresh = () => {
    setTimeout(() => {
      ionRefresherRef.current!.complete();
      setShowCompleteToast(true);
    }, 2500);
  };

  const selectDay = (date: string) => {
    setSelectedDate(date);
    contentRef.current?.scrollToTop();
  };

  // One button per conference day. md shows it under the title and iOS under the large title and searchbar.
  const dayRow = (
    <IonToolbar>
      <IonSegment value={selectedDate} onIonChange={(e) => selectDay(String(e.detail.value))}>
        {days.map((day) => (
          <IonSegmentButton key={day.date} value={day.date} aria-label={formatDayLong(day.date)}>
            <IonLabel>
              <span className="day-weekday">{dayParts(day.date).weekday}</span>
              <span className="day-number">{dayParts(day.date).day}</span>
            </IonLabel>
          </IonSegmentButton>
        ))}
      </IonSegment>
    </IonToolbar>
  );

  return (
    <IonPage ref={setPageElement} id="schedule-page">
      <IonHeader translucent={true}>
        <IonToolbar>
          {!showSearchbar && (
            <IonButtons slot="start">
              <IonMenuButton />
            </IonButtons>
          )}
          {!showSearchbar && <IonTitle>Schedule</IonTitle>}
          {showSearchbar && (
            <IonSearchbar
              showCancelButton="always"
              placeholder="Search"
              onIonInput={(e: CustomEvent) => setSearchText(e.detail.value)}
              onIonCancel={() => {
                // Cancelling hides the searchbar before it reports its cleared value, so clear the search here.
                setShowSearchbar(false);
                setSearchText('');
              }}
            ></IonSearchbar>
          )}

          <IonButtons slot="end">
            {!ios && !showSearchbar && (
              <IonButton aria-label="Search" onClick={() => setShowSearchbar(true)}>
                <IonIcon slot="icon-only" icon={search}></IonIcon>
              </IonButton>
            )}
            {!showSearchbar && (
              <IonButton aria-label="Filter" onClick={() => setShowFilterModal(true)}>
                {mode === 'ios' ? 'Filter' : <IonIcon icon={options} slot="icon-only" />}
              </IonButton>
            )}
          </IonButtons>
        </IonToolbar>
        {!ios && dayRow}
      </IonHeader>

      <IonContent
        ref={contentRef}
        fullscreen={true}
        scrollEvents={true}
        onIonScroll={(e) => onScroll(e.detail.scrollTop)}
      >
        <IonHeader collapse="condense">
          <IonToolbar>
            <IonTitle size="large">Schedule</IonTitle>
          </IonToolbar>
          <IonToolbar>
            <IonSearchbar
              placeholder="Search"
              onIonInput={(e: CustomEvent) => setSearchText(e.detail.value)}
            ></IonSearchbar>
          </IonToolbar>
          {ios && dayRow}
        </IonHeader>

        <IonRefresher slot="fixed" ref={ionRefresherRef} onIonRefresh={doRefresh}>
          <IonRefresherContent />
        </IonRefresher>

        <IonToast
          isOpen={showCompleteToast}
          message="Refresh complete"
          duration={2000}
          onDidDismiss={() => setShowCompleteToast(false)}
        />

        {ios && filterSummary && (
          <button className="filtered-by" aria-haspopup="dialog" onClick={() => setShowFilterModal(true)}>
            Filtered by: <span className="filtered-by-value">{filterSummary}</span>
          </button>
        )}
        {!ios && (
          <div className="filter-chips">
            <button
              className={`filter-chip ion-activatable${favoritesOnly ? ' filter-chip-selected' : ''}`}
              aria-pressed={favoritesOnly}
              onClick={() => setFavoritesOnly(!favoritesOnly)}
            >
              {favoritesOnly && <IonIcon icon={checkmark} aria-hidden="true" />}
              Favorites
              <IonRippleEffect />
            </button>
            <button
              className={`filter-chip ion-activatable${categoriesFiltered ? ' filter-chip-selected' : ''}`}
              aria-haspopup="dialog"
              onClick={() => setShowFilterModal(true)}
            >
              {categoriesFiltered && <IonIcon icon={checkmark} aria-hidden="true" />}
              {categoriesFiltered ? categorySummary : 'Categories'}
              <IonIcon icon={caretDown} aria-hidden="true" />
              <IonRippleEffect />
            </button>
          </div>
        )}

        <SessionList schedule={schedule} listType="all" hide={favoritesOnly} />
        <SessionList schedule={favoritesSchedule} listType="favorites" hide={!favoritesOnly} />
      </IonContent>

      <IonModal
        isOpen={showFilterModal}
        onDidDismiss={() => setShowFilterModal(false)}
        presentingElement={pageElement ?? undefined}
      >
        <SessionListFilter onDismissModal={() => setShowFilterModal(false)} />
      </IonModal>

      <ShareSocialFab hidden={fabHidden} />
    </IonPage>
  );
};

export default connect<OwnProps, StateProps, DispatchProps>({
  mapStateToProps: (state) => ({
    days: selectors.getScheduleDays(state),
    selectedDate: selectors.getSelectedDay(state).date,
    schedule: selectors.getSearchedSchedule(state),
    favoritesSchedule: selectors.getGroupedFavorites(state),
    favoritesOnly: state.data.favoritesOnly,
    allCategories: state.data.allCategories,
    filteredCategories: state.data.filteredCategories,
    mode: getConfig()!.get('mode'),
  }),
  mapDispatchToProps: {
    setSearchText,
    setFavoritesOnly,
    setSelectedDate,
  },
  component: React.memo(SchedulePage),
});
