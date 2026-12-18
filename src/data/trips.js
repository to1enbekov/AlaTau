import { marketText } from '../marketText'
export const trips = [
  {
    id: 1,
    get routeTitle() { return marketText('Большое Алматинское озеро') },
    get date() { return marketText('28 февраля 2026') },
    status: "confirmed",
    get guide() { return marketText('Айгерим Турсын') },
    get services() { return [marketText('Гид'), marketText('Трансфер')] },
    totalPrice: 23000,
    image: "https://images.unsplash.com/photo-1506905925346-21bda4d32df4?w=400&q=80"
  },
  {
    id: 2,
    get routeTitle() { return marketText('Пик Фурманова') },
    get date() { return marketText('15 марта 2026') },
    status: "pending",
    get guide() { return marketText('Нурлан Серкебаев') },
    get services() { return [marketText('Гид'), marketText('Снаряжение')] },
    totalPrice: 35000,
    image: "https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?w=400&q=80"
  },
  {
    id: 3,
    get routeTitle() { return marketText('Ущелье Чарын') },
    get date() { return marketText('10 января 2026') },
    status: "completed",
    get guide() { return marketText('Дана Оспанова') },
    get services() { return [marketText('Гид'), marketText('Трансфер'), marketText('Жильё')] },
    totalPrice: 28000,
    image: "https://images.unsplash.com/photo-1439066615861-d1af74d74000?w=400&q=80"
  }
]

export const statusLabels = {
  get confirmed() { return marketText('Подтверждено') },
  get pending() { return marketText('Ожидает') },
  get completed() { return marketText('Завершено') }
}
