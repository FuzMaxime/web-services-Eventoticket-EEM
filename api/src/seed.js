import argon2 from 'argon2'
import mongoose from 'mongoose'
import { config } from './config.js'
import { connectDb, disconnectDb } from './db.js'
import { User } from './modules/auth/user.model.js'
import { Event } from './modules/catalog/event.model.js'
import { Booking } from './modules/booking/booking.model.js'
import { Ticket } from './modules/booking/ticket.model.js'

// Remet la base dans l'état décrit en annexe B du cahier des charges.
// Les dates sont calculées à partir de maintenant : le jeu de données reste valable quel que soit le jour du seed.

const seedPassword = process.env.SEED_PASSWORD
if (!seedPassword || seedPassword.length < 12 || seedPassword.length > 128) {
  throw new Error('SEED_PASSWORD doit être défini dans .env (12 à 128 caractères)')
}

const DAY = 24 * 60 * 60 * 1000
const HOUR = 60 * 60 * 1000

// Date à `days` jours d'aujourd'hui, à l'heure `hour` (heure locale).
function dayAt(days, hour) {
  const date = new Date()
  date.setHours(hour, 0, 0, 0)
  return new Date(date.getTime() + days * DAY)
}

const ADDRESSES = {
  paris: { street: '12 rue de la Roquette', postalCode: '75011', city: 'Paris' },
  parisB: { street: '211 avenue Jean Jaurès', postalCode: '75019', city: 'Paris' },
  lyon: { street: '8 quai Rambaud', postalCode: '69002', city: 'Lyon' },
  marseille: { street: '41 boulevard de Dunkerque', postalCode: '13002', city: 'Marseille' },
  bordeaux: { street: '3 quai de Bacalan', postalCode: '33300', city: 'Bordeaux' },
  lille: { street: '15 rue de Béthune', postalCode: '59000', city: 'Lille' },
  nantes: { street: '2 boulevard Léon Bureau', postalCode: '44200', city: 'Nantes' },
  toulouse: { street: '6 allée Jean Jaurès', postalCode: '31000', city: 'Toulouse' },
  strasbourg: { street: '1 place de l’Étoile', postalCode: '67000', city: 'Strasbourg' },
  rennes: { street: '20 rue Saint-Hélier', postalCode: '35000', city: 'Rennes' },
}

// [titre, catégorie, lieu, adresse, dans N jours, heure de début, durée (h), capacité, prix (€)]
const UPCOMING = [
  ['Nuit électro au Hangar', 'party', 'Le Hangar 11', 'paris', 5, 23, 6, 400, 18],
  ['Quatuor à cordes : Schubert et Ravel', 'concert', 'Auditorium des Quais', 'lyon', 7, 20, 2, 300, 32],
  ['Festival Rives du Sud', 'festival', 'Parc du Vieux-Port', 'marseille', 30, 14, 58, 5000, 75],
  ['Stand-up : la soirée des nouveaux talents', 'show', 'Théâtre du Bacalan', 'bordeaux', 9, 20, 2, 180, 15],
  ['Conférence Web & Accessibilité', 'conference', 'Centre des congrès du Nord', 'lille', 14, 9, 8, 600, 120],
  ['Rock en cave', 'concert', 'La Cave Saint-Hélier', 'rennes', 11, 21, 3, 150, 12],
  ['Soirée salsa sur les quais', 'party', 'La Guinguette de l’Erdre', 'nantes', 6, 20, 5, 250, 10],
  ['Magie et illusions', 'show', 'Salle Jean Jaurès', 'toulouse', 18, 15, 2, 450, 22],
  ['Jazz au crépuscule', 'concert', 'Le Comptoir Bleu', 'strasbourg', 12, 19, 3, 120, 25],
  ['Rencontres de la data', 'conference', 'Espace Villette', 'parisB', 21, 9, 9, 800, 180],
  ['Festival des Lumières électroniques', 'festival', 'Docks de Lyon', 'lyon', 45, 16, 34, 6000, 89],
  ['Bal des années 80', 'party', 'Le Grand Salon', 'lille', 16, 21, 5, 350, 20],
  ['Opéra en plein air : La Traviata', 'show', 'Jardin des Remparts', 'bordeaux', 40, 21, 3, 1200, 55],
  ['Chorale gospel de Noël', 'concert', 'Chapelle Saint-Jean', 'toulouse', 13, 18, 2, 220, 16],
  ['Sommet du développement durable', 'conference', 'Palais de l’Étoile', 'strasbourg', 35, 9, 32, 900, 250],
  ['Hip-hop session', 'concert', 'Le Hangar 11', 'paris', 23, 20, 4, 400, 28],
  ['Festival du conte et des arts de rue', 'festival', 'Centre historique', 'rennes', 60, 10, 56, 3000, 35],
  ['Cabaret burlesque', 'show', 'Le Petit Velours', 'marseille', 10, 21, 3, 140, 38],
  ['Soirée techno sous les étoiles', 'party', 'Plage du Prado', 'marseille', 52, 22, 7, 2500, 30],
  ['Atelier-conférence : l’IA au quotidien', 'conference', 'Médiathèque centrale', 'nantes', 8, 18, 2, 100, 5],
  ['Récital de piano : Chopin', 'concert', 'Salle Rameau', 'lyon', 27, 20, 2, 500, 42],
  ['Théâtre d’improvisation', 'show', 'La Fabrique', 'nantes', 15, 20, 2, 160, 14],
  ['Festival folk des Flandres', 'festival', 'Citadelle', 'lille', 75, 12, 58, 4000, 60],
  ['Soirée blind test géant', 'party', 'Le Comptoir Bleu', 'strasbourg', 4, 20, 4, 120, 8],
  ['Grande nuit symphonique', 'concert', 'Philharmonie des Quais', 'parisB', 90, 20, 3, 2400, 95],
]

const describe = (title, venue, city) =>
  `${title} : un rendez-vous à ne pas manquer à ${venue}, ${city}. ` +
  'Ouverture des portes 30 minutes avant le début. Billets nominatifs, présentés à l’entrée sur téléphone ou imprimés.'

function eventDoc({ organizer, title, category, venue, addressKey, startDate, hours, capacity, priceEuros, status = 'published' }) {
  const address = ADDRESSES[addressKey]
  return {
    organizer: organizer._id,
    title,
    description: describe(title, venue, address.city),
    category,
    venue,
    address,
    startDate,
    endDate: new Date(startDate.getTime() + hours * HOUR),
    capacity,
    priceCents: priceEuros * 100,
    seatsTaken: 0,
    status,
    publishedAt: status === 'published' ? new Date(startDate.getTime() - 60 * DAY) : undefined,
  }
}

await connectDb(config.mongoUri)

try {
  // 1. Repartir d'une base vide, puis recréer les index (dont les index uniques).
  await mongoose.connection.dropDatabase()
  const models = [User, Event, Booking, Ticket]
  await Promise.all(models.map((model) => model.createCollection()))
  await Promise.all(models.map((model) => model.syncIndexes()))

  // 2. Comptes : un hachage par compte (sel différent).
  const accounts = [
    { email: 'organizer1@eventoticket.test', firstName: 'Claire', lastName: 'Martin', role: 'organizer', organizationName: 'Scènes du Nord' },
    { email: 'organizer2@eventoticket.test', firstName: 'Karim', lastName: 'Benali', role: 'organizer', organizationName: 'Sud Live Productions' },
    { email: 'user1@eventoticket.test', firstName: 'Léa', lastName: 'Dubois', role: 'user' },
    { email: 'user2@eventoticket.test', firstName: 'Hugo', lastName: 'Lefèvre', role: 'user' },
  ]
  const [organizer1, organizer2, user1] = await User.create(
    await Promise.all(
      accounts.map(async (account) => ({ ...account, passwordHash: await argon2.hash(seedPassword) })),
    ),
  )

  // 3. 25 événements publiés à venir, en alternance entre les deux organisateurs.
  const upcoming = UPCOMING.map(([title, category, venue, addressKey, inDays, hour, hours, capacity, priceEuros], i) =>
    eventDoc({
      organizer: i % 2 === 0 ? organizer1 : organizer2,
      title,
      category,
      venue,
      addressKey,
      startDate: dayAt(inDays, hour),
      hours,
      capacity,
      priceEuros,
    }),
  )

  // 4. Un événement publié à une seule place (scénario R1).
  const singleSeat = eventDoc({
    organizer: organizer1,
    title: 'Concert privé : une seule place',
    category: 'concert',
    venue: 'Le Salon d’écoute',
    addressKey: 'paris',
    startDate: dayAt(20, 19),
    hours: 2,
    capacity: 1,
    priceEuros: 50,
  })

  // 5. Deux brouillons, un par organisateur.
  const drafts = [
    eventDoc({
      organizer: organizer1,
      title: 'Brouillon : festival d’été du Nord',
      category: 'festival',
      venue: 'Citadelle',
      addressKey: 'lille',
      startDate: dayAt(180, 14),
      hours: 30,
      capacity: 3500,
      priceEuros: 65,
      status: 'draft',
    }),
    eventDoc({
      organizer: organizer2,
      title: 'Brouillon : soirée reggae au Vieux-Port',
      category: 'party',
      venue: 'Parc du Vieux-Port',
      addressKey: 'marseille',
      startDate: dayAt(120, 21),
      hours: 5,
      capacity: 800,
      priceEuros: 18,
      status: 'draft',
    }),
  ]

  // 6. Deux événements passés.
  const past = [
    eventDoc({
      organizer: organizer1,
      title: 'Concert d’automne : cordes et voix',
      category: 'concert',
      venue: 'Auditorium des Quais',
      addressKey: 'lyon',
      startDate: dayAt(-30, 20),
      hours: 2,
      capacity: 300,
      priceEuros: 28,
    }),
    eventDoc({
      organizer: organizer2,
      title: 'Conférence : bâtir des API robustes',
      category: 'conference',
      venue: 'Centre des congrès du Nord',
      addressKey: 'lille',
      startDate: dayAt(-12, 9),
      hours: 8,
      capacity: 400,
      priceEuros: 90,
    }),
  ]

  await Event.insertMany([...upcoming, singleSeat, ...drafts])
  const pastEvents = await Event.insertMany(past)

  // 7. Réservations payées de user1 sur les événements passés, avec un billet par place.
  const purchases = [
    { event: pastEvents[0], quantity: 2 },
    { event: pastEvents[1], quantity: 1 },
  ]
  for (const { event, quantity } of purchases) {
    const bookedAt = new Date(event.startDate.getTime() - 15 * DAY)
    const booking = await Booking.create({
      user: user1._id,
      event: event._id,
      quantity,
      unitPriceCents: event.priceCents,
      totalCents: event.priceCents * quantity,
      status: 'paid',
      expiresAt: new Date(bookedAt.getTime() + config.bookingTtlSeconds * 1000),
      paidAt: new Date(bookedAt.getTime() + 2 * 60 * 1000),
      billingAddress: { street: '5 rue des Lilas', postalCode: '69003', city: 'Lyon' },
      cardHolder: `${user1.firstName} ${user1.lastName}`,
      cardLast4: '4242',
    })
    await Ticket.insertMany(
      Array.from({ length: quantity }, () => ({
        booking: booking._id,
        event: event._id,
        user: user1._id,
        holder: { firstName: user1.firstName, lastName: user1.lastName },
      })),
    )
    await Event.updateOne({ _id: event._id }, { $inc: { seatsTaken: quantity } })
  }

  const counts = await Promise.all(models.map(async (model) => `${model.modelName}: ${await model.countDocuments()}`))
  console.log(`Seed terminé (${counts.join(', ')})`)
} finally {
  await disconnectDb()
}
