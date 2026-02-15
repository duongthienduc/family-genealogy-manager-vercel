import { FamilyMember, Gender } from './types';

export const INITIAL_MEMBERS: FamilyMember[] = [
  {
    id: '1',
    firstName: 'Arthur',
    lastName: 'Pendragon',
    gender: Gender.MALE,
    birthDate: '1940-05-12',
    isAlive: false,
    deathDate: '2010-03-15',
    spouseIds: ['2'],
    childrenIds: ['3', '4'],
    occupation: 'Farmer',
    placeOfBirth: 'Cornwall, UK',
    biography: 'The patriarch of the family, known for his stubbornness and green thumb.'
  },
  {
    id: '2',
    firstName: 'Guinevere',
    lastName: 'Pendragon',
    gender: Gender.FEMALE,
    birthDate: '1942-08-22',
    isAlive: true,
    spouseIds: ['1'],
    childrenIds: ['3', '4'],
    occupation: 'School Teacher',
    placeOfBirth: 'Bath, UK'
  },
  {
    id: '3',
    firstName: 'Lancelot',
    lastName: 'Pendragon',
    gender: Gender.MALE,
    birthDate: '1965-02-10',
    isAlive: true,
    fatherId: '1',
    motherId: '2',
    spouseIds: ['5'],
    childrenIds: ['6'],
    occupation: 'Engineer',
    placeOfBirth: 'London, UK'
  },
  {
    id: '4',
    firstName: 'Morgana',
    lastName: 'Le Fay',
    gender: Gender.FEMALE,
    birthDate: '1968-11-05',
    isAlive: true,
    fatherId: '1',
    motherId: '2',
    spouseIds: [],
    childrenIds: [],
    occupation: 'Artist',
    placeOfBirth: 'London, UK'
  },
  {
    id: '5',
    firstName: 'Elaine',
    lastName: 'Corbenic',
    gender: Gender.FEMALE,
    birthDate: '1967-04-01',
    isAlive: true,
    spouseIds: ['3'],
    childrenIds: ['6'],
    occupation: 'Doctor'
  },
  {
    id: '6',
    firstName: 'Galahad',
    lastName: 'Pendragon',
    gender: Gender.MALE,
    birthDate: '1995-07-20',
    isAlive: true,
    fatherId: '3',
    motherId: '5',
    spouseIds: [],
    childrenIds: [],
    occupation: 'Software Developer',
    biography: 'A brilliant coder seeking the holy grail of clean code.'
  }
];
