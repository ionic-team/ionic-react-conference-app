import {
  IonHeader,
  IonToolbar,
  IonButtons,
  IonButton,
  IonTitle,
  IonContent,
  IonList,
  IonListHeader,
  IonItem,
  IonCheckbox,
  IonFooter,
  IonIcon,
  IonToggle,
  getMode,
} from '@ionic/react';
import { star } from 'ionicons/icons';
import React, { useState } from 'react';

import './SessionListFilter.css';

import { connect } from '../data/connect';
import { setFavoritesOnly, updateFilteredCategories } from '../data/sessions/sessions.actions';
import { GENERAL_FILTER } from '../models/Schedule';
import { categoryColor } from '../util/categoryColor';

interface OwnProps {
  onDismissModal: () => void;
}

interface StateProps {
  allCategories: string[];
  filteredCategories: string[];
  favoritesOnly: boolean;
}

interface DispatchProps {
  updateFilteredCategories: typeof updateFilteredCategories;
  setFavoritesOnly: typeof setFavoritesOnly;
}

type SessionListFilterProps = OwnProps & StateProps & DispatchProps;

const SessionListFilter: React.FC<SessionListFilterProps> = ({
  allCategories,
  filteredCategories,
  favoritesOnly,
  onDismissModal,
  updateFilteredCategories,
  setFavoritesOnly,
}) => {
  const ios = getMode() === 'ios';
  // The changes stay here until Done, so Cancel, swiping the iOS card down, or tapping the backdrop discards them.
  const [draftCategories, setDraftCategories] = useState(filteredCategories);
  const [draftFavoritesOnly, setDraftFavoritesOnly] = useState(favoritesOnly);

  // Events like meals have no category, so General is a separate row for general events, sorted alphabetically with the categories
  const categoryRows = [GENERAL_FILTER, ...allCategories].sort((a, b) => a.localeCompare(b));

  const toggleCategory = (category: string) => {
    setDraftCategories((categories) =>
      categories.includes(category) ? categories.filter((x) => x !== category) : [...categories, category],
    );
  };

  const handleDone = () => {
    updateFilteredCategories(draftCategories);
    setFavoritesOnly(draftFavoritesOnly);
    onDismissModal();
  };

  const handleReset = () => {
    setDraftFavoritesOnly(false);
    setDraftCategories([]);
  };

  const handleDeselectAll = () => {
    setDraftCategories([]);
  };

  const handleSelectAll = () => {
    setDraftCategories([GENERAL_FILTER, ...allCategories]);
  };

  return (
    <>
      <IonHeader translucent={true} className="session-list-filter">
        <IonToolbar>
          <IonButtons slot="start">
            {ios && <IonButton onClick={onDismissModal}>Cancel</IonButton>}
            {!ios && <IonButton onClick={handleReset}>Reset</IonButton>}
          </IonButtons>

          <IonTitle>Filter Sessions</IonTitle>

          <IonButtons slot="end">
            <IonButton onClick={handleDone} strong>
              Done
            </IonButton>
          </IonButtons>
        </IonToolbar>
      </IonHeader>

      <IonContent className="session-list-filter">
        <IonList lines={ios ? 'inset' : 'full'}>
          <IonItem>
            <IonIcon slot="start" icon={star} color="medium" aria-hidden="true" />
            <IonToggle checked={draftFavoritesOnly} onIonChange={(e) => setDraftFavoritesOnly(e.detail.checked)}>
              Favorites only
            </IonToggle>
          </IonItem>
        </IonList>

        <IonList lines={ios ? 'inset' : 'full'}>
          <IonListHeader>Categories</IonListHeader>

          {categoryRows.map((category) => (
            <IonItem
              key={category}
              style={
                {
                  '--category-color':
                    category === GENERAL_FILTER ? 'var(--ion-color-general)' : categoryColor(category),
                } as React.CSSProperties
              }
            >
              <span className="category-dot" slot="start" aria-hidden="true" />
              <IonCheckbox
                onIonChange={() => toggleCategory(category)}
                checked={draftCategories.includes(category)}
                value={category}
              >
                {category}
              </IonCheckbox>
            </IonItem>
          ))}
        </IonList>
      </IonContent>

      <IonFooter translucent={true} className="session-list-filter">
        <IonToolbar>
          <IonButtons slot="start">
            <IonButton onClick={handleDeselectAll}>Deselect All</IonButton>
          </IonButtons>
          <IonButtons slot="end">
            <IonButton onClick={handleSelectAll}>Select All</IonButton>
          </IonButtons>
        </IonToolbar>
      </IonFooter>
    </>
  );
};

export default connect<OwnProps, StateProps, DispatchProps>({
  mapStateToProps: (state) => ({
    allCategories: state.data.allCategories,
    filteredCategories: state.data.filteredCategories,
    favoritesOnly: state.data.favoritesOnly,
  }),
  mapDispatchToProps: {
    updateFilteredCategories,
    setFavoritesOnly,
  },
  component: SessionListFilter,
});
