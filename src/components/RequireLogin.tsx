import React from 'react';
import { Navigate, useLocation, useResolvedPath } from 'react-router-dom';

import { connect } from '../data/connect';

interface OwnProps {
  children: React.ReactNode;
}

interface StateProps {
  isLoggedin: boolean;
  loading: boolean;
}

interface RequireLoginProps extends OwnProps, StateProps {}

/**
 * Sends a logged out user who opens its page to the sign in page.
 */
const RequireLogin: React.FC<RequireLoginProps> = ({ children, isLoggedin, loading }) => {
  const location = useLocation();
  const routePath = useResolvedPath('.');

  // Wait for the saved login to load before deciding.
  if (loading) {
    return null;
  }

  // A page stays mounted after it is left, so only redirect while this page is the one being shown.
  if (!isLoggedin && location.pathname === routePath.pathname) {
    return <Navigate to="/signin" replace />;
  }

  // Stay mounted while logged out: Ionic keeps a page it has left in the outlet, and a page that unmounts and
  // mounts again off screen shows over the current page. The redirect above keeps it from being opened.
  return children;
};

export default connect<OwnProps, StateProps, {}>({
  mapStateToProps: (state) => ({
    isLoggedin: state.user.isLoggedin,
    loading: state.user.loading,
  }),
  component: RequireLogin,
});
