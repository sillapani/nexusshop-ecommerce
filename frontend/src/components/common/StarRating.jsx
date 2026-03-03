import { Star } from 'lucide-react'
export default function StarRating({ rating, max = 5, size = 'sm' }) {
  const sizes = { sm: 'w-3.5 h-3.5', md: 'w-4 h-4', lg: 'w-5 h-5' }
  return (
    <div className="flex items-center gap-0.5">
      {Array.from({ length: max }).map((_, i) => (
        <Star key={i} className={`${sizes[size]} ${i < Math.round(rating) ? 'fill-amber-400 text-amber-400' : 'text-gray-600'}`} />
      ))}
    </div>
  )
}
