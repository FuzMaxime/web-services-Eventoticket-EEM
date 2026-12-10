import { User } from "./user.model"


export const login = async (email, password) => {

}

export const register = async (firstname, lastname, email, password) => {

  const passwordHash = await argon2.hash(password)

  const createdUser = new User({ firstname, lastname, email, passwordHash })
}
