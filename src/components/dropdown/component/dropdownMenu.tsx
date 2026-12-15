// Dropdown menu container component
import { useLayoutEffect, useState } from 'react'
import { createPortal } from 'react-dom'
import SearchInput from '@/components/dropdown/component/dropdownSearch'
import OptionsList from '@/components/dropdown/component/dropdownOptionList' 
import { DropdownOption } from '@/components/dropdown/handler/TYPE'

interface DropdownMenuProps {
  isOpen: boolean
  searchable: boolean
  isMobile: boolean
  searchTerm: string
  filteredOptions: DropdownOption[]
  selectedValue?: string
  className?: string
  onSearchChange: (term: string) => void
  onSelect: (option: DropdownOption) => void
  onTouchStart: (e: React.TouchEvent) => void
  onTouchEnd: (e: React.TouchEvent, option: DropdownOption) => void
  anchorRef?: React.RefObject<HTMLDivElement | null> // ถ้ามี → render แบบ fixed (ทะลุ overflow ของตาราง/modal)
}

export default function DropdownMenu({
  isOpen,
  searchable,
  isMobile,
  searchTerm,
  filteredOptions,
  selectedValue,
  className = '',
  onSearchChange,
  onSelect,
  onTouchStart,
  onTouchEnd,
  anchorRef
}: DropdownMenuProps) {
  const isDropdownUp = className.includes('dropdown-up')
  const [rect, setRect] = useState<DOMRect | null>(null)

  // คำนวณตำแหน่งจากปุ่มตอนเปิด — render นอก DOM tree เพื่อทะลุ overflow
  useLayoutEffect(() => {
    if (isOpen && anchorRef?.current) setRect(anchorRef.current.getBoundingClientRect())
  }, [isOpen, anchorRef])

  if (!isOpen) return null

  const menuClass = "w-full bg-white border border-gray-200 rounded-lg shadow-lg " +
    "animate-in fade-in-0 zoom-in-95 duration-200 touch-manipulation"

  // โหมด fixed: เด้งขึ้นถ้าด้านล่างไม่พอ (list สูงสุด ~260px)
  if (anchorRef && rect) {
    const estH = Math.min(260, filteredOptions.length * 48 + (searchable ? 56 : 0))
    const up = isDropdownUp || (rect.bottom + estH > window.innerHeight && rect.top > estH)
    return createPortal(
      <div
        data-dropdown-menu
        className={menuClass}
        style={{
          position: 'fixed',
          top: up ? rect.top - estH - 4 : rect.bottom + 4,
          left: rect.left,
          width: rect.width,
          zIndex: 99999,
          touchAction: 'manipulation',
          WebkitTapHighlightColor: 'transparent'
        }}
      >
        {searchable && (
          <SearchInput searchTerm={searchTerm} onChange={onSearchChange} isMobile={isMobile} />
        )}
        <OptionsList
          filteredOptions={filteredOptions}
          selectedValue={selectedValue}
          isMobile={isMobile}
          onSelect={onSelect}
          onTouchStart={onTouchStart}
          onTouchEnd={onTouchEnd}
        />
      </div>,
      document.body
    )
  }

  return (
    <div 
      className={`absolute ${menuClass}`}
      style={{
        top: isDropdownUp ? 'auto' : '100%',
        bottom: isDropdownUp ? '100%' : 'auto',
        marginTop: isDropdownUp ? 0 : 4,
        marginBottom: isDropdownUp ? 4 : 0,
        left: 0,
        width: '100%',
        zIndex: 99999,
        touchAction: 'manipulation',
        WebkitTapHighlightColor: 'transparent'
      }}
    >
      {/* Search Input - แสดงเฉพาะใน desktop */}
      {searchable && (
        <SearchInput
          searchTerm={searchTerm}
          onChange={onSearchChange}
          isMobile={isMobile}
        />
      )}

      {/* Options List */}
      <OptionsList
        filteredOptions={filteredOptions}
        selectedValue={selectedValue}
        isMobile={isMobile}
        onSelect={onSelect}
        onTouchStart={onTouchStart}
        onTouchEnd={onTouchEnd}
      />
    </div>
  )
}