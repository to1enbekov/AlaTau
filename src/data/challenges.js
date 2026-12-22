import { marketText } from '../marketText'
export const challenges = [
  {
    id: 1,
    get title() {
      return marketText('Собери мусор на маршруте')
    },
    get description() {
      return marketText('Возьми с собой мешок и собери 1 кг мусора во время похода')
    },
    points: 10,
    get category() {
      return marketText('Экология')
    },
    completed: false,
  },
  {
    id: 2,
    get title() {
      return marketText('Первое восхождение')
    },
    get description() {
      return marketText('Заверши свой первый маршрут с гидом через приложение')
    },
    points: 15,
    get category() {
      return marketText('Достижение')
    },
    completed: false,
  },
  {
    id: 3,
    get title() {
      return marketText('Фотограф природы')
    },
    get description() {
      return marketText('Поделись 5 фотографиями с маршрута в нашем сообществе')
    },
    points: 5,
    get category() {
      return marketText('Сообщество')
    },
    completed: false,
  },
  {
    id: 4,
    get title() {
      return marketText('Эко-транспорт')
    },
    get description() {
      return marketText('Используй общий трансфер вместо личного автомобиля')
    },
    points: 8,
    get category() {
      return marketText('Экология')
    },
    completed: false,
  },
  {
    id: 5,
    get title() {
      return marketText('Мастер походов')
    },
    get description() {
      return marketText('Заверши 5 разных маршрутов через приложение')
    },
    points: 25,
    get category() {
      return marketText('Достижение')
    },
    completed: false,
  },
]
