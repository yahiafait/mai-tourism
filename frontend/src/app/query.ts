import {QueryClient,useQuery} from '@tanstack/react-query'
import {read,type User} from '../api'

export const client=new QueryClient({defaultOptions:{queries:{retry:false,staleTime:30000}}})
export const useMe=()=>useQuery({queryKey:['me'],queryFn:()=>read<User>('/me')})
