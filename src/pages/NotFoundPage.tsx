import { Link } from 'react-router-dom'

import { getDefaultRouteForRole } from '@/app/navigation'
import { Card } from '@/components/ui/Card'
import { PageHeader } from '@/components/ui/PageHeader'
import { useAuth } from '@/hooks/useAuth'

export default function NotFoundPage() {
  const { session } = useAuth()
  const fallbackRoute = session ? getDefaultRouteForRole(session.user.role) : '/login'

  return (
    <div className="page">
      <PageHeader
        eyebrow="Navigation"
        title="Page not found"
        description="The requested route is not available in the portal."
      />
      <Card title="Return to the portal" description="Use the main portal workspace to continue.">
        <Link to={fallbackRoute} className="button button--link">
          Continue
        </Link>
      </Card>
    </div>
  )
}
