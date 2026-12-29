import { Button } from './ui.jsx'

export default function NotFound({ what }) {
  return (
    <div className="max-w-prose">
      <h1 className="display text-3xl">This {what} isn’t available</h1>
      <p className="mt-3 mb-6">It may have been deleted, or it belongs to a different account.</p>
      <Button to="/groups">Go to your groups</Button>
    </div>
  )
}
