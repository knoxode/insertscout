import {
  HomeIcon,
  WrenchScrewdriverIcon,
  ChartBarSquareIcon,
} from '@heroicons/react/24/outline';

// Map of links to display in the side navigation.
// Depending on the size of the application, this would be stored in a database.
const links = [
  { name: 'Overview', href: '/projects', icon: HomeIcon },
  {
    name: 'Create A New Project',
    href: '/projects/newproject',
    icon: WrenchScrewdriverIcon,
  },
  { name: 'Visualise Results', href: '/projects/visualise', icon: ChartBarSquareIcon },
];

export default function NavLinks() {
  return (
    <div className="flex flex-col gap-2 px-1">
      {links.map((link) => {
        const LinkIcon = link.icon;
        return (
          <a
            key={link.name}
            href={link.href}
            className="flex h-12 items-center jusfify-start p-2 gap-1 border border-primary-60 rounded-md bg-primary-20 text-md font-medium hover:bg-sky-100 hover:text-blue-600"
          >
            <LinkIcon className="w-6" />
            <p className="hidden md:block">{link.name}</p>
          </a>
        );
      })}
    </div>
  );
}
