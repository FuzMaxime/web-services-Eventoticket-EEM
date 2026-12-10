// Prestataire de paiement simulé : seules les deux cartes de test existent.
// Un vrai prestataire (Stripe…) prendrait sa place derrière la même fonction.
const TEST_CARDS = {
  '4242424242424242': 'approved',
  '4000000000000002': 'declined',
}

export const isTestCard = (number) => number in TEST_CARDS

// Renvoie { approved, last4 }. Le numéro complet et le cryptogramme ne sont jamais conservés.
export async function chargeCard(card, amountInCents) {
  return { approved: TEST_CARDS[card.number] === 'approved' && amountInCents > 0, last4: card.number.slice(-4) }
}
