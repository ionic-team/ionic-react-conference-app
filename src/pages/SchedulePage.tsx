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
import { formatDayLong, formatDayShort } from '../util/scheduleTime';
import './SchedulePage.scss';

interface OwnProps {}

interface StateProps {
  days: Schedule[];
  selectedDate: string;
  schedule: Schedule;
  favoritesSchedule: Schedule;
  favoritesOnly: boolean;
  allTracks: string[];
  filteredTracks: string[];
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
  allTracks,
  filteredTracks,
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

  const ios = mode === 'ios';

  const tracksFiltered = filteredTracks.length < allTracks.length;
  const trackSummary =
    filteredTracks.length === 1 ? filteredTracks[0] : `${filteredTracks.length} of ${allTracks.length} Tracks`;
  const filterSummary = [favoritesOnly && 'Favorites', tracksFiltered && trackSummary].filter(Boolean).join(', ');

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
            <IonLabel>{formatDayShort(day.date)}</IonLabel>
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

      <IonContent ref={contentRef} fullscreen={true}>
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
              className={`filter-chip ion-activatable${tracksFiltered ? ' filter-chip-selected' : ''}`}
              aria-haspopup="dialog"
              onClick={() => setShowFilterModal(true)}
            >
              {tracksFiltered && <IonIcon icon={checkmark} aria-hidden="true" />}
              {tracksFiltered ? trackSummary : 'Tracks'}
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

      <ShareSocialFab />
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
    allTracks: state.data.allTracks,
    filteredTracks: state.data.filteredTracks,
    mode: getConfig()!.get('mode'),
  }),
  mapDispatchToProps: {
    setSearchText,
    setFavoritesOnly,
    setSelectedDate,
  },
  component: React.memo(SchedulePage),
});
