import { marketText } from '../marketText'
export const housing = [
  {
    id: 1,
    get title() {
      return marketText('Юрта у горного озера')
    },
    get location() {
      return marketText('Большое Алматинское озеро')
    },
    rating: 4.9,
    price: 8000,
    get priceUnit() {
      return marketText('ночь')
    },
    get amenities() {
      return [marketText('Завтрак'), 'Wi-Fi', marketText('Отопление')]
    },
    image: 'https://images.unsplash.com/photo-1523987355523-c7b5b0dd90a7?w=400&q=80',
  },
  {
    id: 2,
    get title() {
      return marketText('Горный эко-отель')
    },
    get location() {
      return marketText('Ущелье Чарын')
    },
    rating: 4.7,
    price: 15000,
    get priceUnit() {
      return marketText('ночь')
    },
    get amenities() {
      return [marketText('Завтрак'), 'Wi-Fi', 'SPA']
    },
    image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=400&q=80',
  },
  {
    id: 3,
    get title() {
      return marketText('Гостевой дом у подножия')
    },
    get location() {
      return marketText('Пик Фурманова')
    },
    rating: 4.8,
    price: 6000,
    get priceUnit() {
      return marketText('ночь')
    },
    get amenities() {
      return [marketText('Кухня'), 'Wi-Fi', marketText('Камин')]
    },
    image: 'https://images.unsplash.com/photo-1518780664697-55e3ad937233?w=400&q=80',
  },
  {
    id: 4,
    get title() {
      return marketText('Кемпинг у озера')
    },
    get location() {
      return marketText('Кольсайские озера')
    },
    rating: 4.5,
    price: 3000,
    get priceUnit() {
      return marketText('ночь')
    },
    get amenities() {
      return [marketText('Душ'), marketText('Туалет'), marketText('Мангал')]
    },
    image: 'https://images.unsplash.com/photo-1478131143081-80f7f84ca84d?w=400&q=80',
  },
]
