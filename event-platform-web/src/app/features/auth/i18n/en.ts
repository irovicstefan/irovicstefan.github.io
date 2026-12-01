export default {
  errors: {
    title: 'Could not sign in',
    cancelled: 'Sign-in was cancelled. You can try again.',
    unavailable: 'Sign-in is temporarily unavailable. Try again later.',
    unverified: 'Confirm your email using the link in your inbox, then sign in again.',
    disabled: 'Your account is disabled. Contact support.',
    failed: 'We could not complete sign-in. Try again.',
  },
  login: {
    title: 'Sign in',
    intro: 'Continue with Google or your email and password.',
    submit: 'Sign in',
    forgot: 'Forgot password?',
    noAccount: 'No account yet?',
    register: 'Create an account',
  },
  register: {
    title: 'Create an account',
    intro: 'You need an account to accept an invitation from your venue, or to connect your venue as a partner.',
    submit: 'Create account',
    haveAccount: 'Already have an account?',
    signIn: 'Sign in',
  },
  forgot: {
    title: 'Forgot password',
    intro: 'Open the sign-in page and choose Forgot password to reset your password.',
    submit: 'Open sign-in page',
    back: 'Back to sign in',
  },
  invite: {
    title: 'You are invited',
    message: '{{ venue }} invites you to prepare your event on Event Platform.',
    messageNoVenue: 'You are invited to prepare an event on Event Platform.',
    messageCollaborator: '{{ name }} invites you to prepare an event together on Event Platform.',
    event: 'Event',
    date: 'Date',
    venue: 'Venue',
    detail:
      'By accepting, you become the event owner: you manage guests, seating and the guest page, and can invite collaborators. The link is valid until {{ date }} and works once.',
    messageVenueTeam: '{{ name }} invites you to the team of {{ venue }} on Event Platform.',
    acceptedVenue: 'Invitation accepted. Welcome to the venue team.',
    venueDetail: {
      owner:
        'By accepting, you become an owner of the venue: you manage its events, invite organizers and manage the team. The link is valid until {{ date }} and works once.',
      coordinator:
        'By accepting, you become a coordinator of the venue and see its events. The link is valid until {{ date }} and works once.',
    },
    role: 'Your role',
    collaboratorDetail: {
      owner:
        'By accepting, you become an owner of the event, with the same rights as whoever invited you. The link is valid until {{ date }} and works once.',
      editor:
        'By accepting, you can edit guests, seating and the other parts of the event. The link is valid until {{ date }} and works once.',
      viewer: 'By accepting, you can see the event without making changes. The link is valid until {{ date }} and works once.',
    },
    accept: 'Accept invitation',
    accepted: 'Invitation accepted. Welcome to your event.',
    acceptError: 'Could not accept the invitation',
    signedInAs: 'Signed in as {{ name }} ({{ email }}).',
    signInToAccept: 'Sign in to accept',
    noAccount: 'No account yet?',
    register: 'Create an account',
    notFound: 'Invitation link not valid',
    notFoundText: 'Check that you opened the whole link, or ask whoever invited you for a new one.',
    loadError: 'Could not load the invitation',
    home: 'Go to the home page',
    myEvents: 'My events',
    status: {
      accepted: {
        title: 'Invitation already accepted',
        text: 'This link has already been used. If you accepted it, the event is in your events.',
      },
      revoked: {
        title: 'Invitation revoked',
        text: 'This link no longer works. Ask whoever invited you for a new link.',
      },
      expired: {
        title: 'Invitation expired',
        text: 'This link is no longer valid. Ask whoever invited you for a new link.',
      },
    },
  },
};
