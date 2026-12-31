/** Your business. Edit this first: the menu, the answers and Claude all use it. */
export const business = {
    name: 'Corner Table',
    about: 'a small restaurant at 12 Mill Lane',
    greeting: 'Hi, this is Corner Table. What can we do for you?',
    /** Titles: 24 characters at most, ten rows at most. */
    topics: [
        { id: 'hours', title: 'Opening hours', answer: 'We are open *Tuesday to Sunday*, from 17:00 to 23:00.' },
        { id: 'where', title: 'Where to find us', answer: '12 Mill Lane, next to the old post office.' },
        {
            id: 'menu',
            title: 'What is on the menu',
            answer: 'Seasonal plates to share. Half of the menu is vegetarian.',
        },
    ],
};
