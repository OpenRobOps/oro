// Content for the integration map: the platform (core), the consumers on the
// top row, the robot paths on the bottom row, and use cases per robot|consumer.

export type MapLink = {label: string; href: string};

export type MapItem = {
  id: string;
  title: string;
  short: string;
  sub: string;
  name: string;
  /** Label drawn next to the line joining this box to OpenRobOps. */
  link: string;
  /** Second label line, used for the ISO 21423 roles (IMR / IMRFM). */
  sublink?: string;
  tip: string;
  how: string;
  links?: MapLink[];
};

export type MapCore = Pick<MapItem, 'id' | 'name' | 'tip' | 'how' | 'links'>;

export const D: {
  core: MapCore;
  top: MapItem[];
  bot: MapItem[];
  pairs: Record<string, {uses: string[]; note?: string}>;
} = {
  core: {
    id: 'oro',
    name: 'OpenRobOps',
    tip: 'The OpenRobOps platform. It ingests robot data, keeps fleet state, runs missions, maps and dashboards, and exposes all of it through its API.',
    how: 'ORO turns whatever each robot sends into one fleet model, so every consumer above sees the same robots no matter how they connected.',
    links: [
      {label: 'System architecture', href: '/docs/architecture/system-architecture'},
      {label: 'API overview', href: '/docs/api/overview'},
    ],
  },
  top: [
    {
      id: 'app',
      title: 'ORO app',
      short: 'ORO app',
      sub: 'Use as is, or customize the UI',
      name: 'The ORO app',
      link: 'Built in',
      tip: 'ORO’s own web app. Use it directly as your robot operations tool, or customize its UI for your deployment.',
      how: 'The ORO app ships with ORO, so there is nothing to connect. Use it as is for monitoring, teleoperation and incident handling, or tailor the UI to your deployment with custom dashboards and widgets.',
      links: [
        {label: 'Dashboards & widgets', href: '/docs/guides/dashboards-widgets'},
        {label: 'Custom widgets', href: '/docs/extending/custom-widgets'},
      ],
    },
    {
      id: 'rmf',
      title: 'Open-RMF',
      short: 'Open-RMF',
      sub: 'Through the ORO fleet adapter',
      name: 'Open-RMF',
      link: 'Fleet adapter',
      tip: 'Open-RMF coordinates traffic, tasks and shared infrastructure such as doors and lifts across fleets. ORO plugs in as one fleet.',
      how: 'The ORO fleet adapter presents ORO-connected robots to Open-RMF as one fleet. RMF assigns tasks and manages traffic; ORO relays them to the robots and reports progress back.',
      links: [
        {label: 'openrmf-oro-adapter on GitHub', href: 'https://github.com/OpenRobOps/openrmf-oro-adapter'},
      ],
    },
    {
      id: 'isofm',
      title: 'ISO 21423 fleet managers',
      short: 'ISO 21423 FM',
      sub: 'Through the ISO 21423 interface',
      name: 'An ISO 21423 fleet manager',
      link: 'ISO 21423',
      sublink: 'IMRFM',
      tip: 'Third-party fleet managers (IMRFMs, in ISO 21423 terms) that implement the ISO 21423 interface.',
      how: 'ORO exposes its robots through the ISO 21423 interface, so a compliant fleet manager can monitor and command them as if they spoke the standard natively.',
      links: [{label: 'ISO 21423 in OpenRobOps', href: '/docs/iso21423/overview'}],
    },
  ],
  bot: [
    {
      id: 'agent',
      title: 'ROS 2 robot',
      short: 'ROS 2 + agent',
      sub: 'ORO agent + wire protocol',
      name: 'ROS 2 robot with the ORO agent',
      link: 'Wire protocol',
      tip: 'A ROS 2 robot running the ORO agent, which talks to ORO over the ORO wire protocol (MQTT + Protobuf).',
      how: 'The ORO agent runs on the robot beside ROS 2, subscribes to the relevant topics and publishes them to ORO over the wire protocol (MQTT + Protobuf). Commands come back the same way.',
      links: [
        {label: 'Connecting your first robot', href: '/docs/getting-started/connecting-first-robot'},
        {label: 'MQTT & protocols', href: '/docs/architecture/mqtt-protocols'},
      ],
    },
    {
      id: 'sdk',
      title: 'Non-ROS robot',
      short: 'Non-ROS + SDK',
      sub: 'ORO SDK + wire protocol',
      name: 'Non-ROS robot with an ORO SDK',
      link: 'Wire protocol',
      tip: 'A robot without ROS, such as a proprietary or legacy stack, integrated by embedding an ORO SDK.',
      how: 'The robot’s own software uses an ORO SDK to publish state and handle commands over the same wire protocol. To ORO it looks like any other robot.',
      links: [{label: 'MQTT & protocols', href: '/docs/architecture/mqtt-protocols'}],
    },
    {
      id: 'isoconn',
      title: 'ROS 2 robot',
      short: 'ROS 2 + ISO',
      sub: 'iso21423_ros · config only',
      name: 'ROS 2 robot with iso21423_ros',
      link: 'ISO 21423',
      sublink: 'IMR',
      tip: 'A ROS 2 native robot becomes an ISO 21423 IMR through the iso21423_ros connector. On a standard Nav2 robot that takes only a YAML file, no code.',
      how: 'iso21423_ros is a single ROS 2 node configured with a parameter YAML. On a standard Nav2 robot it maps odometry, battery, plans, navigation and docking to ISO 21423 with no code. Anything else, such as vendor actions or extra topics, is a small Python hook named in the same YAML. The robot then works with any ISO 21423 fleet manager; ORO can act as its IMRFM.',
      links: [
        {label: 'ROS 2 connector guide', href: '/docs/iso21423/ros2-connector'},
        {label: 'iso21423_ros on GitHub', href: 'https://github.com/OpenRobOps/iso21423_ros'},
      ],
    },
  ],
  pairs: {
    'agent|app': {uses: ['Day-to-day operations of a ROS 2 fleet: live status, teleop, incidents', 'A deployment-specific UI built with custom dashboards and widgets']},
    'sdk|app': {uses: ['Operating proprietary robots in the same UI as your ROS fleet', 'A full operations UI without building one for your robot']},
    'isoconn|app': {uses: ['Operating ISO 21423 robots with a ready-made UI', 'Keeping robots portable to other ISO 21423 fleet managers']},
    'agent|rmf': {uses: ['ROS 2 AMRs sharing lifts and doors with other fleets', 'ORO for monitoring and teleop, RMF for traffic and tasks']},
    'sdk|rmf': {uses: ['Getting a non-ROS robot into an RMF site without writing a per-vendor RMF adapter']},
    'isoconn|rmf': {uses: ['ISO 21423 robots joining an RMF deployment through one adapter']},
    'agent|isofm': {uses: ['Plugging ROS 2 robots into a site that already runs an ISO 21423 fleet manager', 'Keeping ORO observability alongside it']},
    'sdk|isofm': {uses: ['Making a non-ROS robot available to a third-party ISO 21423 fleet manager']},
    'isoconn|isofm': {
      uses: ['Adding ORO history and dashboards to robots already managed through ISO 21423'],
      note: 'This robot already speaks ISO 21423, so it could connect to the fleet manager directly. Routing through ORO adds history and dashboards, and lets the same robot also feed Open-RMF or your own apps.',
    },
  },
};
