import React from 'react';
import { useAuth } from '../lib/auth';
import { Body, Card, H2, Screen } from './ui';

/** Coach screens are only for the person who has a coach. Everyone else sees this. */
export function coachOnly<P extends object>(Inner: React.ComponentType<P>) {
  return function CoachOnly(props: P) {
    const { coached, loading } = useAuth();
    if (loading) return null;
    if (!coached)
      return (
        <Screen edges={[]}>
          <Card>
            <H2>Not available</H2>
            <Body>This part of Duo Fit is not set up for your account.</Body>
          </Card>
        </Screen>
      );
    return <Inner {...props} />;
  };
}
