/* ==========================================================================
   Navi Wrocławska — Community Mock Data (Separated from Presentation)
   ========================================================================== */
(function initCommunityMockData(global) {
  'use strict';

  const FALLBACK_AVATAR =
    'data:image/svg+xml;utf8,' +
    encodeURIComponent(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="#FDE8EE"/><circle cx="40" cy="30" r="14" fill="#B50036"/><path d="M16 70c0-13.3 10.7-22 24-22s24 8.7 24 22" fill="#B50036"/></svg>'
    );

  const FALLBACK_PHOTO = 'assets/cuisines/polish.jpg';

  const MOCK_POSTS = [
    {
      id: 'post-1',
      author: 'Alex M.',
      university: 'PWr student',
      timeAgo: '20 minutes ago',
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=160&q=80',
      content: "Anyone interested in exploring the Old Town this Saturday? I'm new in Wrocław and would love to meet other international students!",
      image: 'https://images.unsplash.com/photo-1519197924294-4ba991a11128?auto=format&fit=crop&w=900&q=80',
      likes: 24,
      liked: false,
      bookmarked: false,
      interested: false,
      hasInterestButton: true,
      comments: [
        { author: 'Julia K.', text: 'Count me in! What time are you thinking?' },
        { author: 'Daniel A.', text: 'Meet at Rynek near the fountain at 14:00?' }
      ],
      commentCount: 8
    },
    {
      id: 'post-2',
      author: 'Julia K.',
      university: 'PWr student',
      timeAgo: '1 hour ago',
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=160&q=80',
      content: 'Exam season is coming! We are organizing a study session at the university library. Everyone is welcome to join us.',
      image: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=900&q=80',
      likes: 36,
      liked: false,
      bookmarked: false,
      interested: false,
      hasInterestButton: true,
      comments: [
        { author: 'Sofia L.', text: 'I will bring my algorithms notes!' }
      ],
      commentCount: 4
    },
    {
      id: 'post-3',
      author: 'Daniel A.',
      university: 'PWr student',
      timeAgo: '2 hours ago',
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=160&q=80',
      content: 'Found a lovely place to grab lunch with friends after lectures. What are your favourite affordable food spots in Wrocław?',
      image: 'assets/cuisines/burgers.jpg',
      likes: 19,
      liked: false,
      bookmarked: false,
      interested: false,
      hasInterestButton: false,
      comments: [
        { author: 'Alex M.', text: 'Bar Mleczny Miś is unbeatable for student prices!' }
      ],
      commentCount: 3
    },
    {
      id: 'post-4',
      author: 'Sofia L.',
      university: 'PWr student',
      timeAgo: '3 hours ago',
      avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=160&q=80',
      content: 'A few of us are planning a friendly football match this weekend. Looking for more players!',
      image: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=900&q=80',
      likes: 28,
      liked: false,
      bookmarked: false,
      interested: false,
      hasInterestButton: true,
      comments: [
        { author: 'Daniel A.', text: 'I can play goalkeeper or midfield!' }
      ],
      commentCount: 5
    }
  ];

  const MOCK_GROUPS = [
    {
      id: 'grp-intl',
      name: 'International Students',
      members: 128,
      joined: false,
      image: 'https://images.unsplash.com/photo-1523580494863-6f3031224c94?auto=format&fit=crop&w=700&q=80'
    },
    {
      id: 'grp-sports',
      name: 'Sports & Fitness',
      members: 86,
      joined: false,
      image: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=700&q=80'
    },
    {
      id: 'grp-study',
      name: 'Study Buddies',
      members: 104,
      joined: false,
      image: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=700&q=80'
    },
    {
      id: 'grp-explore',
      name: 'Explore Wrocław',
      members: 72,
      joined: false,
      image: 'https://images.unsplash.com/photo-1519197924294-4ba991a11128?auto=format&fit=crop&w=700&q=80'
    }
  ];

  const MOCK_PEOPLE = [
    {
      id: 'ppl-1',
      name: 'Alex M.',
      programme: 'Computer Science',
      university: 'Wrocław University of Science and Technology (PWr)',
      interests: ['Old Town', 'Coffee', 'Hackathons'],
      avatar: 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=200&q=80',
      cover: 'https://images.unsplash.com/photo-1519197924294-4ba991a11128?auto=format&fit=crop&w=600&q=80',
      connected: false
    },
    {
      id: 'ppl-2',
      name: 'Julia K.',
      programme: 'Architecture',
      university: 'Wrocław University of Science and Technology (PWr)',
      interests: ['Design', 'Library', 'Photography'],
      avatar: 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80',
      cover: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=600&q=80',
      connected: false
    },
    {
      id: 'ppl-3',
      name: 'Daniel A.',
      programme: 'Management',
      university: 'Wrocław University of Economics (UEW)',
      interests: ['Street Food', 'Startups', 'Football'],
      avatar: 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=200&q=80',
      cover: 'assets/cuisines/cafes.jpg',
      connected: false
    },
    {
      id: 'ppl-4',
      name: 'Sofia L.',
      programme: 'Engineering',
      university: 'Wrocław University of Science and Technology (PWr)',
      interests: ['Football', 'Running', 'Travel'],
      avatar: 'https://images.unsplash.com/photo-1438761681033-6461ffad8d80?auto=format&fit=crop&w=200&q=80',
      cover: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=600&q=80',
      connected: false
    },
    {
      id: 'ppl-5',
      name: 'Erika N.',
      programme: 'Applied Mathematics',
      university: 'Wrocław University of Science and Technology (PWr)',
      interests: ['Board Games', 'Coffee', 'Hiking'],
      avatar: 'assets/profiles/profile-01.jfif',
      cover: 'https://images.unsplash.com/photo-1523580494863-6f3031224c94?auto=format&fit=crop&w=600&q=80',
      connected: false
    },
    {
      id: 'ppl-6',
      name: 'Priya D.',
      programme: 'Biomedical Engineering',
      university: 'Wrocław University of Science and Technology (PWr)',
      interests: ['Photography', 'Cooking', 'Live Music'],
      avatar: 'assets/profiles/profile-02.jfif',
      cover: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=600&q=80',
      connected: false
    },
    {
      id: 'ppl-7',
      name: 'Lukas B.',
      programme: 'Mechanical Engineering',
      university: 'Wrocław University of Science and Technology (PWr)',
      interests: ['Cycling', 'Football', 'Technology'],
      avatar: 'assets/profiles/profile-03.jfif',
      cover: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=600&q=80',
      connected: false
    },
    {
      id: 'ppl-8',
      name: 'Maria S.',
      programme: 'Environmental Engineering',
      university: 'Wrocław University of Science and Technology (PWr)',
      interests: ['Art', 'Sustainability', 'Travel'],
      avatar: 'assets/profiles/profile-04.jfif',
      cover: 'https://images.unsplash.com/photo-1519197924294-4ba991a11128?auto=format&fit=crop&w=600&q=80',
      connected: false
    }
  ];

  const MOCK_EVENTS = [
    {
      id: 'evt-1',
      title: 'Old Town Walking Meetup',
      dateBadge: 'Sat, 14 Dec',
      location: 'Rynek (Main Market Square)',
      time: '14:00 – 16:30',
      interestedCount: 24,
      joined: false,
      image: 'https://images.unsplash.com/photo-1519197924294-4ba991a11128?auto=format&fit=crop&w=700&q=80'
    },
    {
      id: 'evt-2',
      title: 'International Student Coffee Meetup',
      dateBadge: 'Sun, 15 Dec',
      location: 'Nadodrze Café District',
      time: '11:30 – 13:30',
      interestedCount: 18,
      joined: false,
      image: 'assets/cuisines/cafes.jpg'
    },
    {
      id: 'evt-3',
      title: 'Study Together',
      dateBadge: 'Tue, 17 Dec',
      location: 'PWr Main Library (D-21)',
      time: '17:00 – 20:00',
      interestedCount: 36,
      joined: false,
      image: 'https://images.unsplash.com/photo-1522202176988-66273c2fd55f?auto=format&fit=crop&w=700&q=80'
    },
    {
      id: 'evt-4',
      title: 'Student Football Match',
      dateBadge: 'Thu, 19 Dec',
      location: 'Morskie Oko Sports Pitch',
      time: '18:00 – 19:30',
      interestedCount: 28,
      joined: false,
      image: 'https://images.unsplash.com/photo-1574629810360-7efbbe195018?auto=format&fit=crop&w=700&q=80'
    }
  ];

  global.NaviCommunityMockData = {
    FALLBACK_AVATAR,
    FALLBACK_PHOTO,
    MOCK_POSTS,
    MOCK_GROUPS,
    MOCK_PEOPLE,
    MOCK_EVENTS
  };
})(window);
