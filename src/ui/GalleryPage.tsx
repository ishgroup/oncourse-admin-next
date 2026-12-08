import { useState } from 'react';
import { Award, Calendar, FileText, LayoutGrid, Monitor, Plus, Search, Users, Zap } from 'lucide-react';
import { Badge, Bulk, Button, Card, Chip, Chips, More, Nav, NavGroup, NavItem, Panel, Primary, Progress, Row, SearchField, Section, Stats, Stepper, Switch, System, Table, TextField, Toast } from '.';

/**
 * Every design system component, in each of its states, on invented data. For product to check against the design
 * system, and for anyone building a screen to see what there is. Not in the menu: reached at /design.
 */
export const GalleryPage = () => {
  const [chip, setChip] = useState('all');
  const [on, setOn] = useState(true);
  const [tab, setTab] = useState('overview');
  const [selected, setSelected] = useState('2');
  const [step, setStep] = useState('classes');
  return (
    <System className="gallery">
      <header className="gallery-head">
        <h1 className="gallery-title">Design system components</h1>
        <p className="oc-sub">The onCourse design system as this client draws it. Every screen is built from these and nothing else. Invented data.</p>
      </header>

      <Card className="gallery-card" label="Buttons and badges">
        <Section title="Button">
          <div className="gallery-row"><Button primary icon={Plus}>New class</Button><Button>Export</Button><Button disabled>Charge $0.00</Button></div>
        </Section>
        <Section title="Badge">
          <div className="gallery-row"><Badge kind="ok">Visible online</Badge><Badge kind="warn">Below minimum</Badge><Badge kind="bad">No tutor</Badge><Badge kind="info">Upcoming</Badge><Badge kind="off">Completed</Badge></div>
        </Section>
        <Section title="Chip">
          <Chips label="Quick filters">
            {['all', 'running', 'upcoming', 'no-tutor'].map(key => <Chip key={key} on={chip === key} onClick={() => setChip(key)}>{{ all: 'All', running: 'In progress', upcoming: 'Upcoming', 'no-tutor': 'No tutor' }[key]}</Chip>)}
            <Chip view onClick={() => undefined}>My view: Mornings</Chip>
          </Chips>
        </Section>
      </Card>

      <Card className="gallery-card" label="Fields and switches">
        <Section title="Text field">
          <div className="gallery-grid">
            <TextField label="Course name" required placeholder="e.g. Hospitality and tourism" />
            <TextField label="Email" defaultValue="sam@" error="Add the rest of the address, for example sam@example.com." />
          </div>
        </Section>
        <Section title="Search">
          <SearchField label="Search classes" icon={Search} placeholder="Search by course, code or tutor" />
        </Section>
        <Section title="Switch">
          <Switch label="Show on the website" about="When on, people can find and enrol in this class online." on={on} onChange={setOn} />
        </Section>
      </Card>

      <Card className="gallery-card" label="Table">
        <Bulk>2 selected</Bulk>
        <Table label="Classes" head={['Class', 'Status', 'Starts', 'Enrolled']}>
          {[{ id: '1', code: 'BAR-3', name: 'Barista Basics', badge: <Badge kind="ok">In progress</Badge>, starts: 'Mon 8 Feb', value: 9, max: 12 },
            { id: '2', code: 'CARE-1', name: 'Entry to Care', badge: <><Badge kind="info">Upcoming</Badge> <Badge kind="bad">No tutor</Badge></>, starts: 'Mon 15 Feb', value: 4, max: 16 },
            { id: '3', code: 'FA-14', name: 'First Aid', badge: <Badge kind="off">Completed</Badge>, starts: 'Sat 12 Dec', value: 10, max: 10 }].map(row => (
            <Row key={row.id} selected={selected === row.id} onOpen={() => setSelected(row.id)}>
              <td><Primary code={row.code} name={row.name} /></td><td>{row.badge}</td><td className="oc-num">{row.starts}</td><td><Progress value={row.value} max={row.max} /></td>
            </Row>
          ))}
        </Table>
      </Card>

      <div className="gallery-grid">
        <Panel code="CARE-1" title="Entry to Care" badges={<><Badge kind="info">Upcoming</Badge> <Badge kind="bad">No tutor</Badge></>}
          tabs={[{ key: 'overview', title: 'Overview' }, { key: 'students', title: 'Students' }, { key: 'activity', title: 'Activity' }]} tab={tab} onTab={setTab}
          unsaved={<>Unsaved changes <Button primary>Save</Button><Button>Discard</Button></>}>
          <Section><Stats items={[{ value: 4, label: 'Enrolled' }, { value: 16, label: 'Places' }, { value: '$740', label: 'Taken' }]} /></Section>
          <Section title="Details"><dl className="gallery-facts"><dt>Starts</dt><dd>Mon 15 Feb, 6:00 pm</dd><dt>Room</dt><dd>Kitchen 2</dd></dl><More hidden={3} onClick={() => undefined} /></Section>
        </Panel>
        <div className="gallery-stack">
          <Card label="Stepper"><Stepper label="Front desk steps" current={step} onStep={setStep} steps={[{ key: 'student', title: 'Student', done: true }, { key: 'classes', title: 'Classes' }, { key: 'payment', title: 'Payment', disabled: true }, { key: 'done', title: 'Done', disabled: true }]} /></Card>
          <Card label="Toast"><Section title="Toast"><Toast action={{ label: 'Undo', onClick: () => undefined }}>Tutor assigned to CARE-1</Toast></Section></Card>
          <Card label="Sidebar" className="gallery-nav">
            <Nav label="Example menu">
              <NavItem to="/design" icon={LayoutGrid} end>Dashboard</NavItem>
              <NavGroup title="Teach"><NavItem to="/design/x" icon={Monitor}>Classes</NavItem><NavItem to="/design/y" icon={Calendar}>Timetable</NavItem></NavGroup>
              <NavGroup title="Front desk"><NavItem to="/design/z" icon={Users}>Contacts</NavItem></NavGroup>
              <NavGroup title="Money"><NavItem to="/design/w" icon={FileText} count="20">Invoices</NavItem></NavGroup>
              <NavGroup title="Grow"><NavItem to="/design/v" icon={Zap} count="1">Automation</NavItem><NavItem to="/design/u" icon={Award}>Certificates</NavItem></NavGroup>
            </Nav>
          </Card>
        </div>
      </div>
    </System>
  );
};
