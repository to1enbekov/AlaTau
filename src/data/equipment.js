import { marketText } from '../marketText'
export const equipment = [
  {
    id: 1,
    get name() {
      return marketText('Треккинговые палки')
    },
    get description() {
      return marketText('Лёгкие алюминиевые палки с системой антишок')
    },
    price: 2000,
    get priceUnit() {
      return marketText('день')
    },
    get category() {
      return marketText('Снаряжение')
    },
    rating: 4.6,
    image: 'https://images.unsplash.com/photo-1501555088652-021faa106b9b?w=400&q=80',
  },
  {
    id: 2,
    get name() {
      return marketText('Рюкзак 45L')
    },
    get description() {
      return marketText('Профессиональный туристический рюкзак')
    },
    price: 3500,
    get priceUnit() {
      return marketText('день')
    },
    get category() {
      return marketText('Снаряжение')
    },
    rating: 4.8,
    image: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?w=400&q=80',
  },
  {
    id: 3,
    get name() {
      return marketText('Палатка 2-местная')
    },
    get description() {
      return marketText('Лёгкая палатка для треккинга, вес 1.8 кг')
    },
    price: 5000,
    get priceUnit() {
      return marketText('день')
    },
    get category() {
      return marketText('Снаряжение')
    },
    rating: 4.7,
    image: 'https://images.unsplash.com/photo-1504280390367-361c6d9f38f4?w=400&q=80',
  },
  {
    id: 4,
    get name() {
      return marketText('Спальник (-10°C)')
    },
    get description() {
      return marketText('Тёплый пуховый спальник для горных походов')
    },
    price: 3000,
    get priceUnit() {
      return marketText('день')
    },
    get category() {
      return marketText('Снаряжение')
    },
    rating: 4.9,
    image: 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=400&q=80',
  },
]
