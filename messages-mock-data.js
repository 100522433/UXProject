/* ==========================================================================
   Navi Wrocławska — Student Messaging Mock Data
   ========================================================================== */
(function initMessagingMockData(global) {
  'use strict';

  const FALLBACK_AVATAR =
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="#FDE8EE"/><circle cx="40" cy="30" r="14" fill="#B50036"/><path d="M16 70c0-13.3 10.7-22 24-22s24 8.7 24 22" fill="#B50036"/></svg>'
    );

  const FALLBACK_PHOTO = 'assets/cuisines/polish.jpg';

  const SUGGESTED_STUDENTS = [
    {
      name: 'Alex M.',
      programme: 'Computer Science · PWr',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=160&q=80',
      online: true
    },
    {
      name: 'Julia K.',
      programme: 'Architecture · PWr',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=160&q=80',
      online: true
    },
    {
      name: 'Daniel A.',
      programme: 'Management · UEW',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=160&q=80',
      online: false
    },
    {
      name: 'Sofia L.',
      programme: 'Engineering · PWr',
      avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=160&q=80',
      online: true
    }
  ];

  const MOCK_CONVERSATIONS = [
    {
      id: 'alex-m',
      name: 'Alex M.',
      isGroup: false,
      online: true,
      statusText: 'Online',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=160&q=80',
      latestMessage: 'We can grab some coffee afterwards too.',
      timestamp: '10:42',
      unread: 2,
      messages: [
        { id: 'm1', date: 'Today', from: 'them', sender: 'Alex M.', time: '10:30', text: 'Hey! Are you joining the Old Town meetup this Saturday?' },
        { id: 'm2', date: 'Today', from: 'me', sender: 'Me', time: '10:32', text: 'Hey Alex! Yes, I would love to join. What time are we meeting?' },
        { id: 'm3', date: 'Today', from: 'them', sender: 'Alex M.', time: '10:35', text: 'Around 2 PM at Market Square, near the Town Hall.' },
        { id: 'm4', date: 'Today', from: 'me', sender: 'Me', time: '10:38', text: 'Perfect! Can I bring a friend from my course?' },
        { id: 'm5', date: 'Today', from: 'them', sender: 'Alex M.', time: '10:41', text: 'Of course! Everyone is welcome 😊' },
        { id: 'm6', date: 'Today', from: 'them', sender: 'Alex M.', time: '10:42', text: 'We can grab some coffee afterwards too.' }
      ]
    },
    {
      id: 'julia-k',
      name: 'Julia K.',
      isGroup: false,
      online: true,
      statusText: 'Online',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=160&q=80',
      latestMessage: "Let's meet at the university library tomorrow.",
      timestamp: '10:15',
      unread: 1,
      messages: [
        { id: 'j1', date: 'Today', from: 'them', sender: 'Julia K.', time: '10:08', text: 'Hi! Are you preparing for the upcoming exams?' },
        { id: 'j2', date: 'Today', from: 'me', sender: 'Me', time: '10:11', text: 'Yes, I am looking for a study partner.' },
        { id: 'j3', date: 'Today', from: 'them', sender: 'Julia K.', time: '10:15', text: "Great! Let's meet at the university library tomorrow at 3 PM." },
        { id: 'j4', date: 'Today', from: 'me', sender: 'Me', time: '10:16', text: "That works for me. I'll bring my lecture notes." }
      ]
    },
    {
      id: 'daniel-a',
      name: 'Daniel A.',
      isGroup: false,
      online: false,
      statusText: 'Last seen today at 09:25',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=160&q=80',
      latestMessage: 'The meals are really affordable!',
      timestamp: '09:20',
      unread: 0,
      messages: [
        { id: 'd1', date: 'Today', from: 'them', sender: 'Daniel A.', time: '09:12', text: 'Have you tried any affordable restaurants near campus?' },
        { id: 'd2', date: 'Today', from: 'me', sender: 'Me', time: '09:15', text: 'Not many yet. Do you have any recommendations?' },
        { id: 'd3', date: 'Today', from: 'them', sender: 'Daniel A.', time: '09:20', text: 'Try a local milk bar. The meals are really affordable!' },
        { id: 'd4', date: 'Today', from: 'me', sender: 'Me', time: '09:22', text: "Thanks! I'll check it out after lectures." }
      ]
    },
    {
      id: 'intl-students',
      name: 'International Students',
      isGroup: true,
      online: true,
      statusText: '128 members',
      avatar: 'https://images.unsplash.com/photo-1523580494863-6f3031224c94?auto=format&fit=crop&w=200&q=80',
      latestMessage: "Julia: I'm definitely coming!",
      timestamp: '09:02',
      unread: 3,
      messages: [
        { id: 'i1', date: 'Today', from: 'them', sender: 'Amelia', time: '08:50', text: 'Welcome to all our new members!' },
        {
          id: 'i2',
          date: 'Today',
          from: 'them',
          sender: 'Alex M.',
          time: '08:55',
          text: 'Who is coming to the weekend meetup?',
          image: 'https://images.unsplash.com/photo-1519197924294-4ba991a11128?auto=format&fit=crop&w=700&q=80'
        },
        { id: 'i3', date: 'Today', from: 'them', sender: 'Daniel A.', time: '08:59', text: "I'll be there. Looking forward to meeting everyone." },
        { id: 'i4', date: 'Today', from: 'them', sender: 'Julia K.', time: '09:02', text: "I'm definitely coming!" }
      ]
    },
    {
      id: 'sofia-l',
      name: 'Sofia L.',
      isGroup: false,
      online: true,
      statusText: 'Online',
      avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=160&q=80',
      latestMessage: 'Just bring comfortable sports shoes.',
      timestamp: 'Yesterday',
      unread: 0,
      messages: [
        { id: 's1', date: 'Yesterday', from: 'them', sender: 'Sofia L.', time: '18:10', text: 'We are organizing a football match this weekend.' },
        { id: 's2', date: 'Yesterday', from: 'me', sender: 'Me', time: '18:14', text: 'Sounds fun! Is it open to beginners?' },
        { id: 's3', date: 'Yesterday', from: 'them', sender: 'Sofia L.', time: '18:20', text: 'Absolutely! Just bring comfortable sports shoes.' }
      ]
    },
    {
      id: 'study-buddies',
      name: 'Study Buddies',
      isGroup: true,
      online: true,
      statusText: '104 members',
      avatar: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=200&q=80',
      latestMessage: 'Thank you! That will be very helpful.',
      timestamp: 'Yesterday',
      unread: 0,
      messages: [
        {
          id: 'sb1',
          date: 'Yesterday',
          from: 'them',
          sender: 'Julia K.',
          time: '16:05',
          text: 'I uploaded some revision notes for our study session.',
          attachment: { name: 'Exam Revision Notes.pdf', size: '1.4 MB' }
        },
        { id: 'sb2', date: 'Yesterday', from: 'them', sender: 'Daniel A.', time: '16:10', text: 'Should we meet at the library tomorrow?' },
        { id: 'sb3', date: 'Yesterday', from: 'me', sender: 'Me', time: '16:12', text: 'Yes, that would be very helpful.' }
      ]
    }
  ];

  global.NaviMessagingMockData = {
    FALLBACK_AVATAR,
    FALLBACK_PHOTO,
    SUGGESTED_STUDENTS,
    MOCK_CONVERSATIONS
  };
})(window);
