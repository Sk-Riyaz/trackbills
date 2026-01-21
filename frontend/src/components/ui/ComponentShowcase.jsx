import { useState } from 'react';
import { Button, Input, Select, Modal, Card } from './index';
import './ComponentShowcase.css';

/**
 * Component Showcase
 * 
 * Visual demonstration of all UI components
 * Use this as a reference for component usage
 */
function ComponentShowcase() {
    const [modalOpen, setModalOpen] = useState(false);
    const [inputValue, setInputValue] = useState('');
    const [selectValue, setSelectValue] = useState('');

    const selectOptions = [
        { value: 'option1', label: 'Option 1' },
        { value: 'option2', label: 'Option 2' },
        { value: 'option3', label: 'Option 3' }
    ];

    return (
        <div className="showcase-container">
            <h1>UI Component Library Showcase</h1>
            <p className="showcase-subtitle">
                Visual demonstration of all available components
            </p>

            {/* Button Showcase */}
            <Card title="Buttons" subtitle="Various button variants and sizes">
                <div className="showcase-section">
                    <h4>Variants</h4>
                    <div className="button-group">
                        <Button variant="primary">Primary</Button>
                        <Button variant="secondary">Secondary</Button>
                        <Button variant="success">Success</Button>
                        <Button variant="warning">Warning</Button>
                        <Button variant="danger">Danger</Button>
                        <Button variant="info">Info</Button>
                        <Button variant="ghost">Ghost</Button>
                        <Button variant="link">Link</Button>
                    </div>

                    <h4>Sizes</h4>
                    <div className="button-group">
                        <Button size="sm">Small</Button>
                        <Button size="md">Medium</Button>
                        <Button size="lg">Large</Button>
                    </div>

                    <h4>With Icons</h4>
                    <div className="button-group">
                        <Button icon="✓" variant="success">Confirm</Button>
                        <Button icon="✕" variant="danger">Cancel</Button>
                        <Button icon="➕" variant="primary">Add</Button>
                        <Button icon="📝" variant="secondary">Edit</Button>
                        <Button icon="🗑️" variant="danger" iconPosition="right">
                            Delete
                        </Button>
                    </div>

                    <h4>States</h4>
                    <div className="button-group">
                        <Button loading>Loading</Button>
                        <Button disabled>Disabled</Button>
                        <Button fullWidth variant="primary">Full Width Button</Button>
                    </div>
                </div>
            </Card>

            {/* Input Showcase */}
            <Card title="Inputs" subtitle="Form input fields with various configurations">
                <div className="showcase-section">
                    <div className="form-grid">
                        <Input
                            label="Basic Input"
                            placeholder="Enter text..."
                            value={inputValue}
                            onChange={(e) => setInputValue(e.target.value)}
                        />

                        <Input
                            label="Required Field"
                            placeholder="Required..."
                            required
                        />

                        <Input
                            label="With Error"
                            placeholder="Enter email..."
                            error="Invalid email address"
                        />

                        <Input
                            label="With Help Text"
                            placeholder="Username..."
                            helpText="Must be at least 3 characters"
                        />

                        <Input
                            label="Price Input"
                            type="number"
                            prefix="₹"
                            placeholder="0.00"
                        />

                        <Input
                            label="Email Input"
                            type="email"
                            prefix="@"
                            placeholder="username"
                        />

                        <Input
                            label="Percentage"
                            type="number"
                            suffix="%"
                            placeholder="0"
                        />

                        <Input
                            label="Disabled Input"
                            value="Cannot edit"
                            disabled
                        />
                    </div>
                </div>
            </Card>

            {/* Select Showcase */}
            <Card title="Selects" subtitle="Dropdown select fields">
                <div className="showcase-section">
                    <div className="form-grid">
                        <Select
                            label="Basic Select"
                            options={selectOptions}
                            value={selectValue}
                            onChange={(e) => setSelectValue(e.target.value)}
                        />

                        <Select
                            label="Required Select"
                            options={selectOptions}
                            placeholder="Choose an option..."
                            required
                        />

                        <Select
                            label="With Error"
                            options={selectOptions}
                            error="Please select an option"
                        />

                        <Select
                            label="With Help Text"
                            options={selectOptions}
                            helpText="Select your preference"
                        />
                    </div>
                </div>
            </Card>

            {/* Modal Showcase */}
            <Card title="Modal" subtitle="Dialog and confirmation modals">
                <div className="showcase-section">
                    <div className="button-group">
                        <Button onClick={() => setModalOpen(true)}>
                            Open Modal
                        </Button>
                    </div>

                    <Modal
                        isOpen={modalOpen}
                        onClose={() => setModalOpen(false)}
                        title="Example Modal"
                        size="md"
                        footer={
                            <>
                                <Button variant="secondary" onClick={() => setModalOpen(false)}>
                                    Cancel
                                </Button>
                                <Button variant="primary" onClick={() => setModalOpen(false)}>
                                    Confirm
                                </Button>
                            </>
                        }
                    >
                        <p>This is an example modal dialog.</p>
                        <p>It demonstrates the modal component with header, body, and footer sections.</p>
                        <p>You can close it by clicking the X button, pressing Escape, or clicking the backdrop.</p>
                    </Modal>
                </div>
            </Card>

            {/* Card Showcase */}
            <Card title="Cards" subtitle="Content containers with various styles">
                <div className="showcase-section">
                    <div className="card-grid">
                        <Card variant="default" title="Default Card">
                            <p>This is a default card with border and subtle shadow.</p>
                        </Card>

                        <Card variant="outlined" title="Outlined Card">
                            <p>This card has a thicker border and no shadow.</p>
                        </Card>

                        <Card variant="elevated" title="Elevated Card">
                            <p>This card has a larger shadow for emphasis.</p>
                        </Card>

                        <Card
                            hover
                            title="Hover Card"
                            subtitle="Try hovering over this"
                        >
                            <p>This card lifts slightly when you hover over it.</p>
                        </Card>

                        <Card
                            title="Card with Action"
                            headerAction={<Button size="sm">Action</Button>}
                        >
                            <p>This card has an action button in the header.</p>
                        </Card>

                        <Card
                            title="Card with Footer"
                            footer={
                                <Button fullWidth variant="primary">
                                    View Details
                                </Button>
                            }
                        >
                            <p>This card has a footer section with a button.</p>
                        </Card>
                    </div>
                </div>
            </Card>

            {/* Design Tokens */}
            <Card title="Design Tokens" subtitle="CSS variables for consistent styling">
                <div className="showcase-section">
                    <h4>Colors</h4>
                    <div className="color-palette">
                        <div className="color-swatch" style={{ background: 'var(--color-primary)' }}>
                            <span>Primary</span>
                        </div>
                        <div className="color-swatch" style={{ background: 'var(--color-success)' }}>
                            <span>Success</span>
                        </div>
                        <div className="color-swatch" style={{ background: 'var(--color-warning)' }}>
                            <span>Warning</span>
                        </div>
                        <div className="color-swatch" style={{ background: 'var(--color-danger)' }}>
                            <span>Danger</span>
                        </div>
                        <div className="color-swatch" style={{ background: 'var(--color-info)' }}>
                            <span>Info</span>
                        </div>
                        <div className="color-swatch" style={{ background: 'var(--color-secondary)' }}>
                            <span>Secondary</span>
                        </div>
                    </div>

                    <h4>Spacing Scale</h4>
                    <div className="spacing-demo">
                        {['xs', 'sm', 'md', '', 'lg', 'xl', '2xl', '3xl'].map((size) => (
                            <div key={size} className="spacing-item">
                                <div
                                    className="spacing-box"
                                    style={{ width: `var(--spacing-${size || 'base'})` }}
                                />
                                <span>{size || 'base'}</span>
                            </div>
                        ))}
                    </div>

                    <h4>Typography Scale</h4>
                    <div className="typography-demo">
                        <p style={{ fontSize: 'var(--font-xs)' }}>Extra Small (xs)</p>
                        <p style={{ fontSize: 'var(--font-sm)' }}>Small (sm)</p>
                        <p style={{ fontSize: 'var(--font-base)' }}>Base</p>
                        <p style={{ fontSize: 'var(--font-lg)' }}>Large (lg)</p>
                        <p style={{ fontSize: 'var(--font-xl)' }}>Extra Large (xl)</p>
                        <p style={{ fontSize: 'var(--font-2xl)' }}>2X Large (2xl)</p>
                        <p style={{ fontSize: 'var(--font-3xl)' }}>3X Large (3xl)</p>
                    </div>
                </div>
            </Card>
        </div>
    );
}

export default ComponentShowcase;
