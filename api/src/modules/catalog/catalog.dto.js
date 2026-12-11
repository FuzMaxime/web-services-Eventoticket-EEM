export function toEventModel(input) {
  const data = {}

  if (input.title !== undefined) data.title = input.title
  if (input.description !== undefined) data.description = input.description
  if (input.category !== undefined) data.category = input.category
  if (input.venue !== undefined) data.venue = input.venue
  if (input.address !== undefined) data.address = input.address
  if (input.startsAt !== undefined) data.startDate = new Date(input.startsAt)
  if (input.endsAt !== undefined) data.endDate = new Date(input.endsAt)
  if (input.priceInCents !== undefined) data.priceCents = input.priceInCents
  if (input.capacity !== undefined) data.capacity = input.capacity

  return data
}

function toAddressDto(address) {
  return {
    street: address.street,
    postalCode: address.postalCode,
    city: address.city,
  }
}

export function toPublicEventDto(event) {
  return {
    id: event._id.toString(),
    title: event.title,
    organizationName: event.organizer.organizationName,
    description: event.description,
    category: event.category,
    venue: event.venue,
    address: toAddressDto(event.address),
    startsAt: event.startDate.toISOString(),
    endsAt: event.endDate.toISOString(),
    priceInCents: event.priceCents,
    availableSeats: event.capacity - event.seatsTaken,
    imageUrl: null,
  }
}

export function toOrganizerEventDto(event) {
  return {
    ...toPublicEventDto(event),
    status: event.status,
    capacity: event.capacity,
  }
}
