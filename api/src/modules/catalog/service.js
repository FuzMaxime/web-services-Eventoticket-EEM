import mongoose from 'mongoose'
import { Event } from './model.js'
import { HttpError } from '../shared/error.js'

// Échappe les caractères spéciaux pour utiliser un texte dans une RegExp.
function escapeRegex(text) {
    return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

// Compare deux valeurs (dates, adresses) via leur version JSON.
function isSameValue(a, b) {
    return JSON.stringify(a) === JSON.stringify(b)
}

export const createEvent = async (userId, eventData) => {
    const event = await Event.create({
        ...eventData,
        organizer: userId,
        status: 'draft',
        seatsTaken: 0,
    })
    return event.populate('organizer', 'organizationName')
}

const getOwnedEvent = async (userId, eventId) => {
    if (!mongoose.isValidObjectId(eventId)) {
        throw new HttpError(404, 'Événement introuvable')
    }

    const event = await Event.findOne({ _id: eventId, organizer: userId })
    if (!event) {
        throw new HttpError(404, 'Événement introuvable')
    }
    return event.populate('organizer', 'organizationName')
}

export const getEventById = async (eventId) => {
    if (!mongoose.isValidObjectId(eventId)) {
        throw new HttpError(404, 'Événement introuvable')
    }

    const event = await Event.findOne({ _id: eventId, status: 'published' })
    if (!event) {
        throw new HttpError(404, 'Événement introuvable')
    }
    return event.populate('organizer', 'organizationName')
}

export const getEvents = async (city, category, page, limit) => {
    const query = { status: 'published', endDate: { $gt: new Date() } }
    if (city) {
        query['address.city'] = new RegExp(`^${escapeRegex(city)}$`, 'i') // insensible à la casse
    }
    if (category) {
        query.category = category
    }

    const [events, total] = await Promise.all([
        Event.find(query)
            .sort({ startDate: 1, _id: 1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .populate('organizer', 'organizationName'),
        Event.countDocuments(query)
    ])

    return { events, total }
}

export const getOrganizerEvents = async (userId, page, limit) => {
    const query = { organizer: userId }
    const [events, total] = await Promise.all([
        Event.find(query)
            .sort({ startDate: 1, _id: 1 })
            .skip((page - 1) * limit)
            .limit(limit)
            .populate('organizer', 'organizationName'),
        Event.countDocuments(query)
    ])
    return { events, total }
}

export const getOrganizerEventById = async (userId, eventId) => {
    const event = await getOwnedEvent(userId, eventId)
    return event
}

export const updateEvent = async (userId, eventId, updateData, publish = false) => {
    const event = await getOwnedEvent(userId, eventId)

    if (event.endDate <= new Date()) {
        throw new HttpError(409, 'Impossible de modifier un événement passé')
    }

    if (event.status === 'published') {
        for (const field of ['venue', 'address', 'startDate', 'endDate']) {
            if (updateData[field] !== undefined && !isSameValue(updateData[field], event[field])) {
                throw new HttpError(409, `Impossible de modifier le champ ${field} d'un événement publié`)
            }
        }
    }

    const startDate = updateData.startDate ?? event.startDate
    const endDate = updateData.endDate ?? event.endDate
    if (endDate <= startDate) {
        throw new HttpError(400, 'La date de fin doit être après la date de début')
    }

    if (publish && event.status === 'draft') {
        if (startDate <= new Date()) {
            throw new HttpError(409, 'Impossible de publier un événement dont la date de début est passée')
        }
        updateData.status = 'published'
        updateData.publishedAt = new Date()
    }

    const query = { _id: eventId, organizer: userId, status: event.status }
    if (updateData.capacity !== undefined) {
        query.seatsTaken = { $lte: updateData.capacity }
    }

    const updatedEvent = await Event.findOneAndUpdate(
        query,
        { $set: updateData },
        { returnDocument: 'after', runValidators: true },
    ).populate('organizer', 'organizationName')

    if (!updatedEvent) {
        throw new HttpError(409, 'Impossible de modifier l’événement : capacité inférieure aux places déjà prises')
    }

    return updatedEvent
}