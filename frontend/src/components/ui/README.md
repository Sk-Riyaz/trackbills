# UI Component Library

A comprehensive, consistent UI component library for the TrackBills application.

## 🎨 Design System

All components follow a centralized design system with consistent:
- **Colors**: Primary, secondary, success, warning, danger, info
- **Typography**: Font sizes, weights, and line heights
- **Spacing**: Consistent padding and margins
- **Shadows**: Elevation levels
- **Border Radius**: Consistent rounding
- **Transitions**: Smooth animations

## 📦 Components

### Button

Versatile button component with multiple variants and sizes.

#### Usage

```jsx
import { Button } from './components/ui';

// Primary button
<Button variant="primary" onClick={handleClick}>
    Save
</Button>

// Button with icon
<Button variant="success" icon="✓" size="lg">
    Confirm
</Button>

// Loading state
<Button loading>
    Processing...
</Button>

// Full width
<Button fullWidth variant="danger">
    Delete All
</Button>
```

#### Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `variant` | `'primary' \| 'secondary' \| 'success' \| 'warning' \| 'danger' \| 'info' \| 'ghost' \| 'link'` | `'primary'` | Button style variant |
| `size` | `'sm' \| 'md' \| 'lg'` | `'md'` | Button size |
| `disabled` | `boolean` | `false` | Disabled state |
| `loading` | `boolean` | `false` | Loading state with spinner |
| `fullWidth` | `boolean` | `false` | Full width button |
| `icon` | `string` | - | Icon to display (emoji or character) |
| `iconPosition` | `'left' \| 'right'` | `'left'` | Icon position |
| `onClick` | `function` | - | Click handler |
| `type` | `'button' \| 'submit' \| 'reset'` | `'button'` | Button type |

### Input

Form input field with label, error states, and prefix/suffix support.

#### Usage

```jsx
import { Input } from './components/ui';

// Basic input
<Input
    label="Name"
    name="name"
    value={name}
    onChange={(e) => setName(e.target.value)}
    required
/>

// Input with prefix (currency)
<Input
    label="Price"
    type="number"
    prefix="₹"
    value={price}
    onChange={handlePriceChange}
/>

// Input with error
<Input
    label="Email"
    type="email"
    value={email}
    onChange={handleEmailChange}
    error="Invalid email address"
/>

// Input with help text
<Input
    label="Username"
    helpText="Must be at least 3 characters"
/>
```

#### Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `label` | `string` | - | Input label |
| `type` | `string` | `'text'` | Input type |
| `name` | `string` | - | Input name |
| `value` | `string \| number` | - | Input value |
| `placeholder` | `string` | - | Placeholder text |
| `required` | `boolean` | `false` | Required field |
| `disabled` | `boolean` | `false` | Disabled state |
| `error` | `string` | - | Error message |
| `helpText` | `string` | - | Help text below input |
| `prefix` | `string` | - | Prefix text/icon (e.g., ₹, @) |
| `suffix` | `string` | - | Suffix text/icon |
| `onChange` | `function` | - | Change handler |

### Select

Dropdown select field with custom styling.

#### Usage

```jsx
import { Select } from './components/ui';

const fruitOptions = [
    { value: 'apple', label: 'Apple' },
    { value: 'banana', label: 'Banana' },
    { value: 'orange', label: 'Orange' }
];

<Select
    label="Choose a fruit"
    options={fruitOptions}
    value={selectedFruit}
    onChange={(e) => setSelectedFruit(e.target.value)}
    placeholder="Select fruit"
    required
/>

// With error
<Select
    label="Category"
    options={categoryOptions}
    value={category}
    onChange={handleCategoryChange}
    error="Please select a category"
/>
```

#### Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `label` | `string` | - | Select label |
| `name` | `string` | - | Select name |
| `value` | `string \| number` | - | Selected value |
| `options` | `Array<{value, label, disabled?}>` | `[]` | Options array |
| `placeholder` | `string` | `'Select an option'` | Placeholder |
| `required` | `boolean` | `false` | Required field |
| `disabled` | `boolean` | `false` | Disabled state |
| `error` | `string` | - | Error message |
| `helpText` | `string` | - | Help text |
| `onChange` | `function` | - | Change handler |

### Modal

Accessible modal dialog with backdrop.

#### Usage

```jsx
import { Modal, Button } from './components/ui';

function MyComponent() {
    const [isOpen, setIsOpen] = useState(false);

    return (
        <>
            <Button onClick={() => setIsOpen(true)}>
                Open Modal
            </Button>

            <Modal
                isOpen={isOpen}
                onClose={() => setIsOpen(false)}
                title="Confirm Action"
                size="md"
                footer={
                    <>
                        <Button variant="secondary" onClick={() => setIsOpen(false)}>
                            Cancel
                        </Button>
                        <Button variant="danger" onClick={handleConfirm}>
                            Delete
                        </Button>
                    </>
                }
            >
                <p>Are you sure you want to delete this item?</p>
            </Modal>
        </>
    );
}
```

#### Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `isOpen` | `boolean` | - | **Required**. Modal open state |
| `onClose` | `function` | - | **Required**. Close handler |
| `title` | `string` | - | Modal title |
| `children` | `node` | - | Modal content |
| `footer` | `node` | - | Modal footer content |
| `size` | `'sm' \| 'md' \| 'lg' \| 'xl' \| 'full'` | `'md'` | Modal size |
| `showCloseButton` | `boolean` | `true` | Show X close button |
| `closeOnBackdrop` | `boolean` | `true` | Close when clicking backdrop |

### Card

Container component for grouping related content.

#### Usage

```jsx
import { Card, Button } from './components/ui';

// Basic card
<Card title="User Profile">
    <p>Name: John Doe</p>
    <p>Email: john@example.com</p>
</Card>

// Card with header action
<Card
    title="Recent Orders"
    subtitle="Last 30 days"
    headerAction={
        <Button size="sm" variant="secondary">View All</Button>
    }
>
    <OrdersList />
</Card>

// Card with footer
<Card
    title="Total Revenue"
    footer={<Button fullWidth variant="primary">View Details</Button>}
    variant="elevated"
    hover
>
    <h2>₹1,234,567</h2>
</Card>
```

#### Props

| Prop | Type | Default | Description |
|------|------|---------|-------------|
| `title` | `string` | - | Card title |
| `subtitle` | `string` | - | Card subtitle |
| `headerAction` | `node` | - | Action element in header |
| `children` | `node` | - | Card content |
| `footer` | `node` | - | Card footer content |
| `variant` | `'default' \| 'outlined' \| 'elevated'` | `'default'` | Card style variant |
| `padding` | `'none' \| 'sm' \| 'md' \| 'lg'` | `'md'` | Card body padding |
| `hover` | `boolean` | `false` | Lift on hover effect |

## 🎨 Design Tokens

Access design tokens directly:

```jsx
// In your CSS (using CSS variables)
.my-component {
    color: var(--color-primary);
    padding: var(--spacing-lg);
    border-radius: var(--radius-md);
    box-shadow: var(--shadow-md);
}
```

### Available Tokens

- **Colors**: `--color-primary`, `--color-success`, `--color-danger`, etc.
- **Spacing**: `--spacing-xs`, `--spacing-sm`, `--spacing`, `--spacing-lg`, etc.
- **Typography**: `--font-xs`, `--font-sm`, `--font-base`, etc.
- **Shadows**: `--shadow-sm`, `--shadow`, `--shadow-md`, `--shadow-lg`, etc.
- **Radius**: `--radius-sm`, `--radius`, `--radius-md`, `--radius-lg`, etc.
- **Transitions**: `--transition-fast`, `--transition`, `--transition-slow`

## 💡 Best Practices

### 1. **Import from index**
```jsx
// ✅ Good
import { Button, Input, Modal } from './components/ui';

// ❌ Avoid
import Button from './components/ui/Button';
import Input from './components/ui/Input';
```

### 2. **Use design tokens**
```jsx
// ✅ Good
.my-card {
    padding: var(--spacing-lg);
    color: var(--color-primary);
}

// ❌ Avoid
.my-card {
    padding: 24px;
    color: #3b82f6;
}
```

### 3. **Consistent variants**
Use the same variant names across components:
- `primary` for main actions
- `secondary` for less important actions
- `danger` for destructive actions
- `success` for positive confirmations
- `warning` for caution
- `info` for informational

### 4. **Accessibility**
- Always provide labels for form inputs
- Use proper button types (`submit`, `button`, `reset`)
- Modals are keyboard accessible (Escape to close)
- Focus management is handled automatically

## 🔄 Migration Guide

### Updating existing components

**Before:**
```jsx
<button className="btn btn-primary" onClick={handleClick}>
    Save
</button>

<input 
    type="text"
    className="form-input"
    value={name}
    onChange={handleChange}
/>
```

**After:**
```jsx
<Button variant="primary" onClick={handleClick}>
    Save
</Button>

<Input
    value={name}
    onChange={handleChange}
/>
```

## 🚀 Future Enhancements

Planned components:
- [ ] Checkbox & Radio
- [ ] Textarea
- [ ] Badge
- [ ] Alert / Toast
- [ ] Dropdown Menu
- [ ] Tabs
- [ ] Table
- [ ] Pagination
- [ ] Breadcrumbs
- [ ] DatePicker
- [ ] Autocomplete

## 📝 Contributing

When adding new components:

1. Follow the existing component structure
2. Use PropTypes for type checking
3. Include JSDoc comments
4. Use design tokens from `design-system.css`
5. Make components accessible
6. Add usage examples to this README

## 📄 License

Part of the TrackBills application.
