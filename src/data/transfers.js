import { marketText } from '../marketText'
export const transfers = [
  {
    id: 1,
    get title() {
      return marketText('Алматы → Большое Алматинское озеро')
    },
    provider: 'MountainTransfer',
    rating: 4.7,
    price: 8000,
    get priceUnit() {
      return marketText('машина')
    },
    get capacity() {
      return marketText('4 человека')
    },
    get duration() {
      return marketText('1.5 часа')
    },
  },
  {
    id: 2,
    get title() {
      return marketText('Алматы → Пик Фурманова')
    },
    provider: 'AlpTransfer',
    rating: 4.8,
    price: 6000,
    get priceUnit() {
      return marketText('машина')
    },
    get capacity() {
      return marketText('4 человека')
    },
    get duration() {
      return marketText('1 час')
    },
  },
  {
    id: 3,
    get title() {
      return marketText('Алматы → Ущелье Чарын')
    },
    provider: 'KazakhTravel',
    rating: 4.6,
    price: 15000,
    get priceUnit() {
      return marketText('машина')
    },
    get capacity() {
      return marketText('6 человек')
    },
    get duration() {
      return marketText('3 часа')
    },
  },
  {
    id: 4,
    get title() {
      return marketText('Алматы → Кольсайские озера')
    },
    provider: 'MountainTransfer',
    rating: 4.9,
    price: 18000,
    get priceUnit() {
      return marketText('машина')
    },
    get capacity() {
      return marketText('6 человек')
    },
    get duration() {
      return marketText('4 часа')
    },
  },
]
